"""
Scrape Engine using Scrapling
Core functions: fetch, extract, chunk, LLM, assemble.
"""

import os
import time
import json
import logging
from concurrent.futures import ThreadPoolExecutor, as_completed
from typing import List, Dict, Any, Optional, Callable, Tuple
from dataclasses import dataclass, asdict
from urllib.parse import urlparse, urljoin

from scrapling.fetchers import DynamicFetcher, StealthyFetcher
from bs4 import BeautifulSoup
import requests

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@dataclass
class PageAssets:
    images: List[str]
    documents: List[str]
    videos: List[str]


@dataclass
class ScrapeResult:
    url: str
    prompt: str
    summary: str
    extracted_data: Dict[str, Any]
    assets: Dict[str, List[str]]
    metadata: Dict[str, Any]

    def to_dict(self):
        return asdict(self)


def fetch_page(url: str, timeout: int = 600) -> Any:
    """Fetch page using Scrapling DynamicFetcher (primary) with StealthyFetcher fallback."""
    logger.info(f"Fetching {url} with Scrapling DynamicFetcher...")

    try:
        # Primary: Use DynamicFetcher with robust settings (like universal script)
        response = DynamicFetcher.fetch(
            url,
            headless=True,
            network_idle=True,
            wait_for=8000,
            load_dom=True,
            timeout=timeout * 1000,
        )

        # DynamicFetcher returns an ExtractorPage. We need to extract html and soup.
        if hasattr(response, 'html_content'):
            html = response.html_content
            soup = BeautifulSoup(html, "html.parser")
        elif hasattr(response, 'html'):
            html = response.html
            soup = BeautifulSoup(html, "html.parser")
        elif hasattr(response, 'text'):
            html = response.text
            soup = BeautifulSoup(html, "html.parser")
        else:
            html = str(response)
            soup = BeautifulSoup(html, "html.parser")

        logger.info(f"Successfully fetched {url} via DynamicFetcher (size: {len(html)} chars)")

        # Wrap in SimplePage interface for compatibility with extract_assets and extract_text
        class SimplePage:
            def __init__(self, html, soup):
                self.html_content = html
                self.soup = soup
            def css(self, selector):
                return self.soup.select(selector)
            def get_all_text(self):
                return self.soup.get_text(separator="\n", strip=True)
            @property
            def text(self):
                return self.get_all_text()

        return SimplePage(html, soup)

    except Exception as e:
        logger.error(f"DynamicFetcher failed for {url}: {e}")
        logger.info(f"Trying StealthyFetcher fallback for {url}...")
        try:
            response = StealthyFetcher.fetch(
                url,
                headless=True,
                network_idle=True,
                wait_for=8000,
                load_dom=True,
                timeout=timeout * 1000,
            )

            # Scrapling 0.4.x: Handle both Response and ExtractorPage formats
            if hasattr(response, 'html_content'):
                # It's an ExtractorPage from StealthyFetcher with proper attributes
                html = response.html_content
                page = response
            elif hasattr(response, 'soup') and response.soup:
                soup = response.soup
                html = str(soup)
                # Wrap to match DynamicFetcher interface
                class SimplePage:
                    def __init__(self, html, soup):
                        self.html_content = html
                        self.soup = soup
                    def css(self, selector):
                        return self.soup.select(selector)
                    def get_all_text(self):
                        return self.soup.get_text(separator="\n", strip=True)
                    @property
                    def text(self):
                        return self.get_all_text()
                page = SimplePage(html, soup)
            elif hasattr(response, 'html'):
                html = response.html
                soup = BeautifulSoup(html, "html.parser")
                class SimplePage:
                    def __init__(self, html, soup):
                        self.html_content = html
                        self.soup = soup
                    def css(self, selector):
                        return self.soup.select(selector)
                    def get_all_text(self):
                        return self.soup.get_text(separator="\n", strip=True)
                    @property
                    def text(self):
                        return self.get_all_text()
                page = SimplePage(html, soup)
            elif hasattr(response, 'text'):
                html = response.text
                soup = BeautifulSoup(html, "html.parser")
                class SimplePage:
                    def __init__(self, html, soup):
                        self.html_content = html
                        self.soup = soup
                    def css(self, selector):
                        return self.soup.select(selector)
                    def get_all_text(self):
                        return self.soup.get_text(separator="\n", strip=True)
                    @property
                    def text(self):
                        return self.get_all_text()
                page = SimplePage(html, soup)
            else:
                html = str(response)
                soup = BeautifulSoup(html, "html.parser")
                class SimplePage:
                    def __init__(self, html, soup):
                        self.html_content = html
                        self.soup = soup
                    def css(self, selector):
                        return self.soup.select(selector)
                    def get_all_text(self):
                        return self.soup.get_text(separator="\n", strip=True)
                    @property
                    def text(self):
                        return self.get_all_text()
                page = SimplePage(html, soup)

            logger.info(f"Successfully fetched {url} via StealthyFetcher fallback (size: {len(html)} chars)")
            return page

        except Exception as e2:
            logger.error(f"All fetchers failed for {url}: {e2}")
            raise e2


def extract_text(page: Any) -> str:
    """Extract all visible text from page."""
    if hasattr(page, 'get_all_text'):
        return page.get_all_text()
    return page.text


def extract_assets(page: Any, url: str) -> PageAssets:
    """Extract asset URLs from page with support for lazy-loaded images."""
    from urllib.parse import urljoin

    def abs_url(src: str) -> str:
        if not src:
            return ""
        if src.startswith("http"):
            return src
        if src.startswith("//"):
            return "https:" + src
        return urljoin(url, src)

    soup = page.soup if hasattr(page, 'soup') else None
    if not soup:
        return PageAssets(images=[], documents=[], videos=[])

    # Images: check multiple attributes for lazy loading
    images = set()
    for img in soup.find_all("img"):
        # Priority order for image sources - use the first available
        src = (
            img.get("data-src") or
            img.get("data-original") or
            img.get("data-lazy-src") or
            img.get("src")
        )
        if src:
            img_url = abs_url(src)
            if img_url:
                images.add(img_url)
        # Only check srcset if no other source was found
        elif not src:
            srcset = img.get("srcset")
            if srcset:
                # Get the first URL from srcset
                first_src = srcset.split(",")[0].strip().split(" ")[0]
                if first_src:
                    img_url = abs_url(first_src)
                    if img_url:
                        images.add(img_url)

    # Documents: <a href="...pdf">
    doc_exts = ('.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx')
    documents = []
    for a in soup.find_all("a", href=True):
        href = a["href"].lower()
        if any(href.endswith(ext) for ext in doc_exts):
            documents.append(abs_url(a["href"]))

    # Videos: <video src="..."> and <source src="...">
    videos = []
    for v in soup.find_all("video"):
        src = (
            v.get("data-src") or
            v.get("src")
        )
        if src:
            videos.append(abs_url(src))
        # Check source children
        for source in v.find_all("source"):
            src = source.get("data-src") or source.get("src")
            if src:
                videos.append(abs_url(src))

    return PageAssets(images=list(images), documents=documents, videos=videos)


def extract_links(page: Any, base_url: str) -> List[str]:
    """Extract all unique absolute links from the page."""
    if not hasattr(page, 'soup') or page.soup is None:
        return []
    links = []
    seen = set()
    for a in page.soup.find_all('a', href=True):
        href = a['href']
        if not href or href.startswith(('javascript:', 'mailto:', 'tel:', '#')):
            continue
        # Make absolute URL
        if href.startswith('http'):
            abs_url = href
        elif href.startswith('//'):
            abs_url = 'https:' + href
        elif href.startswith('/'):
            # absolute path relative to domain
            parsed = urlparse(base_url)
            abs_url = f"{parsed.scheme}://{parsed.netloc}{href}"
        else:
            # relative path
            abs_url = urljoin(base_url, href)
        if abs_url not in seen:
            seen.add(abs_url)
            links.append(abs_url)
    return links


def detect_language(prompt: str) -> str:
    """Simple heuristic: return 'en' if likely English, else 'id'."""
    import re
    english_words = {
        'the', 'and', 'is', 'in', 'on', 'at', 'to', 'of', 'for',
        'extract', 'all', 'get', 'please', 'find', 'list', 'show',
        'summarize', 'summary', 'scrape', 'data', 'information',
        'title', 'description', 'content', 'body', 'text'
    }
    words = re.findall(r'\b[a-z]{3,}\b', prompt.lower())
    if not words:
        return "id"
    en_count = sum(1 for w in words if w in english_words)
    return "en" if en_count / len(words) >= 0.3 else "id"


def call_llm(prompt: str, content: str, system_msg: Optional[str] = None, model: str = "nvidia/nemotron-3-super-120b-a12b:free") -> str:
    """Call LLM via OpenRouter API."""
    api_key = os.getenv("OPENROUTER_API_KEY")
    if not api_key:
        logger.error("OPENROUTER_API_KEY not set in environment")
        raise RuntimeError("OPENROUTER_API_KEY not set")

    user_msg = f"Prompt: {prompt}\n\nContent:\n{content}" if content else f"Prompt: {prompt}"

    payload = {
        "model": model,
        "messages": [
            {"role": "system", "content": system_msg or "You are a helpful assistant."},
            {"role": "user", "content": user_msg}
        ],
        "temperature": 0.1
    }
    headers = {
        "Authorization": f"Bearer {api_key.strip()}",
        "Content-Type": "application/json",
        "HTTP-Referer": "https://scrapr.calvinandrean.web.id",
        "X-Title": "Scrapr Engine"
    }

    try:
        logger.info(f"Calling OpenRouter with model: {model}")
        resp = requests.post(
            "https://openrouter.ai/api/v1/chat/completions",
            json=payload,
            headers=headers,
            timeout=120
        )
        
        if resp.status_code != 200:
            logger.error(f"OpenRouter error {resp.status_code}: {resp.text}")
            resp.raise_for_status()
            
        result = resp.json()
        if "choices" not in result or not result["choices"]:
            logger.error(f"Invalid response from OpenRouter: {result}")
            return "Error: No response from AI."
            
        raw = result["choices"][0]["message"]["content"].strip()

        # Remove markdown code fences if present
        import re
        pattern = r"^```(?:json)?\s*([\s\S]*?)```$"
        m = re.search(pattern, raw, re.MULTILINE)
        if m:
            raw = m.group(1).strip()
        return raw
    except Exception as e:
        logger.error(f"Exception during LLM call: {str(e)}")
        raise e


def _count_items(data: Any) -> int:
    """Count total number of extracted items (list elements or dict leaf values that are lists)."""
    if isinstance(data, dict):
        total = 0
        for v in data.values():
            total += _count_items(v)
        return total
    if isinstance(data, list):
        return len(data)
    return 0


def hierarchical_summarize(
    text: str,
    prompt: str,
    system_msg: str,
    chunk_size: int = 100000
) -> str:
    """Summarize large text by chunking and hierarchical synthesis."""
    # If text fits in one chunk, process directly
    if len(text) <= chunk_size:
        return call_llm(prompt, text, system_msg)

    # Split text into chunks by character count
    chunks = [text[i : i + chunk_size] for i in range(0, len(text), chunk_size)]

    # Determine language from system_msg content
    is_indonesian = "Anda" in system_msg or "ringkasan" in system_msg.lower()

    # System messages for chunk summarization (plain text, no markdown)
    if is_indonesian:
        chunk_system = (
            "Anda adalah ahli ringkasan. Berikan ringkasan singkat dari teks berikut, "
            "fokus pada informasi penting, fakta, dan poin utama. Buat dalam bentuk paragraf yang jelas. "
            "JANGAN gunakan markdown atau format khusus. Hanya teks biasa."
        )
        synthesis_system = (
            "Anda adalah ahli penulisan teknis. Gabungkan ringkasan-ringkasan di atas menjadi satu "
            "ringkasan koheren dan komprehensif dalam bahasa Indonesia. Gunakan format yang rapi "
            "dengan paragraf yang jelas dan pemisah antar bagian. Hindari pengulangan."
        )
        synthesis_prompt = "Gabungkan ringkasan-chunk berikut menjadi satu ringkasan lengkap yang koheren. Pastikan tidak ada informasi terulang dan alur logis terjaga."
    else:
        chunk_system = (
            "You are a summarization expert. Provide a concise summary of the following text, "
            "focusing on key facts, entities, and main points. Write in clear paragraphs. "
            "DO NOT use markdown or special formatting. Plain text only."
        )
        synthesis_system = (
            "You are an expert technical writer. Synthesize these chunk summaries into a single "
            "coherent and comprehensive summary in English. Use clean formatting with clear paragraphs "
            "and section separators. Avoid repetition."
        )
        synthesis_prompt = "Synthesize these chunk summaries into a single coherent comprehensive summary. Ensure no repetition and maintain logical flow."

    # Summarize each chunk
    chunk_summaries = []
    for chunk in chunks:
        summary = call_llm(prompt, chunk, chunk_system)
        chunk_summaries.append(summary)

    # Combine chunk summaries for final synthesis
    combined_summaries = "\n\n--- CHUNK SUMMARY ---\n\n".join(chunk_summaries)

    # Generate final synthesized summary
    final_summary = call_llm(synthesis_prompt, combined_summaries, synthesis_system)
    return final_summary


def scrape(
    url: str,
    prompt: Optional[str] = None,
    include_images: bool = True,
    include_documents: bool = True,
    include_videos: bool = False,
    page_depth: int = 1,
    on_progress: Optional[Callable[[int, str], None]] = None
) -> ScrapeResult:
    """Main scraping function with parallel AI calls."""
    def _p(percent: int, message: str = ""):
        if on_progress:
            try:
                on_progress(percent, message)
            except Exception:
                pass

    _p(0, "Initializing scraper...")  # start
    start = time.time()

    # Crawl pages according to page_depth
    base_netloc = urlparse(url).netloc
    visited = set()
    pages_queue = [(url, 1)]
    collected_pages: List[Tuple[str, str, PageAssets]] = []
    original_page = None
    MAX_PAGES = 10

    _p(5, f"Starting to crawl {url}...")

    while pages_queue and len(visited) < MAX_PAGES:
        cur_url, depth = pages_queue.pop(0)
        if cur_url in visited:
            continue
        visited.add(cur_url)
        try:
            _p(10 + len(visited) * 3, f"Fetching page: {cur_url[:50]}...")
            page = fetch_page(cur_url)
            if depth == 1:
                original_page = page
            text_page = extract_text(page)
            assets = extract_assets(page, cur_url)
            collected_pages.append((cur_url, text_page, assets))
            
            if depth < page_depth and depth < 5 and len(visited) < MAX_PAGES:
                _p(15, f"Extracting links from page {len(visited)}...")
                links = extract_links(page, cur_url)
                for link in links:
                    link_netloc = urlparse(link).netloc
                    if link_netloc == base_netloc and link not in visited:
                        pages_queue.append((link, depth + 1))
        except Exception as e:
            logger.error(f"Failed to scrape {cur_url}: {e}")
            continue

    if not collected_pages:
        _p(100, "Failed to fetch any pages")
        return ScrapeResult(
            url=url,
            prompt=prompt,
            summary="Failed to fetch any pages.",
            extracted_data={},
            assets={"images": [], "documents": [], "videos": []},
            metadata={"error": "no pages fetched"}
        )

    # Combine all text
    combined_text = ""
    for page_url, text_page, _ in collected_pages:
        combined_text += f"\n\n--- Page: {page_url} ---\n\n{text_page}"

    # Merge assets
    all_images = set()
    all_documents = set()
    all_videos = set()
    for _, _, assets in collected_pages:
        all_images.update(assets.images)
        all_documents.update(assets.documents)
        all_videos.update(assets.videos)

    filtered_assets = {
        "images": list(all_images) if include_images else [],
        "documents": list(all_documents) if include_documents else [],
        "videos": list(all_videos) if include_videos else []
    }

    _p(30, f"Crawling complete! Found {len(collected_pages)} pages, extracting content...")

    # Extract title and description
    soup = original_page.soup if hasattr(original_page, 'soup') else None
    title = soup.title.string if soup and soup.title else ""
    desc_tag = soup.find("meta", attrs={"name": "description"}) if soup else None
    description = desc_tag["content"] if desc_tag and desc_tag.get("content") else ""

    lang = detect_language(prompt or "extract data")

    _p(35, f"Preparing AI analysis in {'English' if lang == 'en' else 'Indonesian'}...")

    # Prepare system prompts for 3 parallel AI calls
    if lang == "en":
        overview_system = (
            "You are a web content analysis expert. Analyze the webpage content and provide "
            "a comprehensive overview with key insights.\n\n"
            "CRITICAL FORMATTING RULES:\n"
            "1. Add BLANK LINES (empty lines) between every section\n"
            "2. Format like this example:\n\n"
            "Title Here\n\n"
            "Description paragraph here...\n\n"
            "Key Sections\n\n"
            "Section Name\n\n"
            "Details here...\n\n"
            "3. Use • for bullet points with line breaks between items\n"
            "4. Do NOT use markdown symbols like *, #, or - for headers\n"
            "5. ALWAYS use double newlines (blank lines) between sections"
        )
        raw_system = (
            "You are a data extraction assistant. Extract structured data from the webpage "
            "and return ONLY valid JSON. Identify entities, attributes, and relationships. "
            "Return a well-structured JSON object with meaningful keys. Do NOT include "
            "explanations, markdown, or code fences. Just the JSON data."
        )
        summary_system = (
            "You are an expert technical writer. Create a beautifully formatted summary using Markdown.\n\n"
            "MANDATORY FORMAT:\n"
            "# Main Title\n\n"
            "Introduction paragraph here with proper spacing...\n\n"
            "## Section Name\n\n"
            "Content with **bold** highlights and proper breaks...\n\n"
            "## Another Section\n\n"
            "More content with:\n\n"
            "• Bullet point one\n\n"
            "• Bullet point two\n\n"
            "• Bullet point three\n\n"
            "## Summary\n\n"
            "Conclusion here...\n\n"
            "RULES:\n"
            "- EVERY section MUST be separated by a BLANK LINE (double newline)\n"
            "- Use # for titles, ## for sections, ### for subsections\n"
            "- Add blank line AFTER every header\n"
            "- Add blank line BETWEEN every paragraph\n"
            "- Use • for bullets with blank lines between them\n"
            "- Use **text** for bold emphasis"
        )
    else:
        overview_system = (
            "Anda adalah ahli analisis konten web. Analisis konten halaman web dan berikan "
            "ikhtisar komprehensif dengan wawasan utama. Fokus pada topik utama, struktur, "
            "dan informasi penting. Tulis dalam paragraf jelas dengan format minimal. "
            "JANGAN gunakan simbol markdown seperti *, #, atau -. Gunakan teks biasa dengan "
            "daftar bernomor atau berpoin menggunakan pemisah sederhana seperti '1. ' atau '• '."
        )
        raw_system = (
            "Anda adalah asisten ekstraksi data. Ekstrak data terstruktur dari halaman web "
            "dan kembalikan HANYA JSON yang valid. Identifikasi entitas, atribut, dan relasi. "
            "Kembalikan objek JSON yang terstruktur dengan baik dengan kunci yang bermakna. "
            "Jangan sertakan penjelasan, markdown, atau code fences. Hanya data JSON."
        )
        summary_system = (
            "Anda adalah penulis teknis dan strategist konten ahli. Buat ringkasan komprehensif, "
            "dengan format yang indah dari konten halaman web menggunakan Markdown kaya.\n\n"
            "## PERSYARATAN FORMAT PENTING:\n"
            "- Anda HARUS menggunakan jeda baris (newline) yang tepat antar bagian\n"
            "- Gunakan # untuk judul utama (H1) diikuti DUA newline\n"
            "- Gunakan ## untuk header bagian (H2) diikuti SATU newline\n"
            "- Gunakan ### untuk subbagian (H3) diikuti SATU newline\n"
            "- Gunakan **tebal** untuk penekanan istilah penting\n"
            "- Gunakan *miring* untuk penekanan sekunder\n"
            "- Gunakan poin bullet (- item) untuk daftar, masing-masing di barisnya sendiri\n"
            "- Gunakan daftar bernomor (1. item) untuk item berurutan, masing-masing di barisnya sendiri\n"
            "- Tambahkan baris kosong antar paragraf dan bagian\n"
            "- Gunakan format [teks link](URL) untuk URL yang disebutkan\n"
            "- Gunakan > kutipan untuk kutipan penting atau sorotan\n"
            "- Gunakan format `kode` untuk istilah teknis atau nilai\n\n"
            "## Struktur (WAJIB):\n"
            "# Judul Utama\n\n"
            "Paragraf pengantar di sini...\n\n"
            "## Bagian Utama\n"
            "- Poin 1\n"
            "- Poin 2\n"
            "- Poin 3\n\n"
            "## Ringkasan\n"
            "Poin penting di sini...\n\n"
            "Buat tampilan yang menarik dengan SPASI dan JEDA BARIS yang TEPAT antar semua bagian."
        )

    _p(40, "Starting AI analysis (3 parallel calls)...")

    # Execute 3 parallel AI calls
    results = {}
    
    with ThreadPoolExecutor(max_workers=3) as executor:
        # Adjust limits: larger single-pass for overview/raw, hierarchical for summary
        overview_limit = 50000
        raw_limit = 50000

        future_overview = executor.submit(
            call_llm, prompt or "Analyze this webpage", combined_text[:overview_limit], overview_system
        )
        future_raw = executor.submit(
            call_llm, prompt or "Extract structured data", combined_text[:raw_limit], raw_system
        )
        future_summary = executor.submit(
            hierarchical_summarize, combined_text, prompt or "Summarize this webpage", summary_system
        )

        # Collect results as they complete
        for future in as_completed([future_overview, future_raw, future_summary]):
            try:
                if future == future_overview:
                    results['overview'] = future.result()
                    _p(60, "Overview analysis complete!")
                elif future == future_raw:
                    raw_result = future.result()
                    # Try to parse as JSON
                    try:
                        results['raw'] = json.loads(raw_result)
                    except json.JSONDecodeError:
                        results['raw'] = {"extracted_text": raw_result}
                    _p(80, "Data extraction complete!")
                elif future == future_summary:
                    results['summary'] = future.result()
                    _p(90, "Summary generation complete!")
            except Exception as e:
                logger.error(f"AI call failed: {e}")
                if 'overview' not in results:
                    results['overview'] = "Analysis failed."
                if 'raw' not in results:
                    results['raw'] = {}
                if 'summary' not in results:
                    results['summary'] = "Summary generation failed."

    _p(95, "Finalizing results...")

    # Ensure all results exist
    overview = results.get('overview', "No analysis available.")
    raw_data = results.get('raw', {})
    summary = results.get('summary', "No summary available.")

    # Processing time
    processing_time = round(time.time() - start, 2)

    metadata = {
        "title": title,
        "description": description,
        "fetched_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "content_length": len(combined_text),
        "pages_scraped": len(collected_pages),
        "processing_time_sec": processing_time,
        "items_found": _count_items(raw_data),
        "page_depth": page_depth,
    }

    _p(100, f"Scraping complete! ({processing_time}s)")
    
    return ScrapeResult(
        url=url,
        prompt=prompt or "",
        summary=overview,
        extracted_data={
            "analysis": overview,
            "structured_data": raw_data,
            "markdown_summary": summary,
            "assets": filtered_assets
        },
        assets=filtered_assets,
        metadata=metadata
    )


if __name__ == "__main__":
    import sys
    if len(sys.argv) < 3:
        print("Usage: python scraper.py <URL> <PROMPT> [--no-images] [--no-docs] [--videos]")
        sys.exit(1)

    url = sys.argv[1]
    prompt = sys.argv[2]
    include_images = "--no-images" not in sys.argv
    include_docs = "--no-docs" not in sys.argv
    include_videos = "--videos" in sys.argv

    result = scrape(url, prompt, include_images, include_docs, include_videos)
    print(json.dumps(result.to_dict(), indent=2, ensure_ascii=False))
