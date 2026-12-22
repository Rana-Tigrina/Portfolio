"""Build the public, text-based résumé with ReportLab 4.4.10."""

from pathlib import Path

import reportlab
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas


OUTPUT = Path(__file__).resolve().parents[2] / "public/gravity/Munawwar-Malook.pdf"
FONT_DIR = Path(reportlab.__file__).parent / "fonts"
for face, filename in [("Body", "Vera.ttf"), ("Bold", "VeraBd.ttf")]:
    pdfmetrics.registerFont(TTFont(face, str(FONT_DIR / filename)))

GITHUB = "https://github.com/Rana-Tigrina"
LINKEDIN = "https://www.linkedin.com/in/md-munawwar-malook-6a310a434"
SITE = "https://portfolio-rana-bbdf.vercel.app"
EMAIL = "munawwar9022@gmail.com"
INK, TEAL, MUTED = "#102D40", "#00635F", "#364A58"
WIDTH, HEIGHT = A4
MARGIN = 40
CONTENT = WIDTH - 2 * MARGIN


class Resume:
    """Draw each text run in reading order, including visible contact links."""

    def __init__(self):
        self.canvas = Canvas(str(OUTPUT), pagesize=A4, invariant=1)
        self.canvas.setAuthor("Munawwar Malook")
        self.canvas.setTitle("Munawwar Malook | AI Engineer")
        self.canvas.setSubject("AI engineering, information retrieval and natural language processing")
        self.y = 40

    def text(self, value, size=10, face="Body", color=INK, offset=0, url=None):
        c = self.canvas
        width = c.stringWidth(value, face, size)
        if width + offset > CONTENT + 0.1:
            raise ValueError(f"Line too wide by {width + offset - CONTENT:.1f} pt: {value}")
        x = MARGIN + offset
        baseline = HEIGHT - self.y - size
        c.setFillColor(HexColor(color))
        c.setFont(face, size)
        c.drawString(x, baseline, value)
        if url:
            c.linkURL(url, (x, baseline - 3, x + width, baseline + size))
        return offset + width

    def paragraph(self, value, size=10.1, leading=14, bullet=False):
        indent = 13 if bullet else 0
        if bullet:
            self.text("•", size, "Bold", TEAL)
        line = ""
        for word in value.split():
            candidate = (line + " " + word).strip()
            if self.canvas.stringWidth(candidate, "Body", size) > CONTENT - indent:
                self.text(line, size, offset=indent)
                self.y += leading
                line = word
            else:
                line = candidate
        self.text(line, size, offset=indent)
        self.y += leading

    def section(self, name):
        self.y += 14
        self.text(name.upper(), 11.3, "Bold", TEAL)
        self.y += 16
        self.canvas.setStrokeColor(HexColor("#97B9B6"))
        self.canvas.setLineWidth(0.65)
        self.canvas.line(MARGIN, HEIGHT - self.y, WIDTH - MARGIN, HEIGHT - self.y)
        self.y += 6

    def entry(self, title, date):
        self.text(title, 11.2, "Bold")
        date_width = self.canvas.stringWidth(date, "Body", 9.8)
        self.text(date, 9.8, color=MUTED, offset=CONTENT - date_width)
        self.y += 17

    def job(self, title, date, bullets):
        self.entry(title, date)
        for point in bullets:
            self.paragraph(point, bullet=True)
            self.y += 2
        self.y += 10

    def project(self, title, repository, tools, points):
        assert len(points) == 3
        url = f"{GITHUB}/{repository}"
        self.text(title, 13, "Bold", url=url)
        self.y += 18
        self.text(tools, 9.9, "Bold", TEAL)
        self.y += 17
        for point in points:
            self.paragraph(point, size=10.5, leading=14.4, bullet=True)
            self.y += 3
        self.y += 10

    def end_page(self):
        if self.y > HEIGHT - 30:
            raise ValueError(f"Content ends at {self.y:.1f} pt on page {self.canvas.getPageNumber()}")
        self.canvas.showPage()
        self.y = 40


def build():
    r = Resume()
    r.text("Munawwar Malook", 25, "Bold")
    r.y += 32
    r.text("AI Engineer  |  Delhi, India", 12, "Bold", TEAL)
    r.y += 21
    x = r.text(EMAIL, 10, url=f"mailto:{EMAIL}")
    r.text("  |  ", offset=x)
    r.text(SITE.removeprefix("https://"), 10, offset=x+16, url=SITE)
    r.y += 15
    x = r.text("github.com/Rana-Tigrina", 10, url=GITHUB)
    r.text("  |  ", offset=x)
    r.text(LINKEDIN.removeprefix("https://www."), 10, offset=x+16, url=LINKEDIN)
    r.y += 21
    r.paragraph(
        "AI engineer specializing in document extraction, natural language processing (NLP) and "
        "retrieval-augmented generation (RAG). Built tools that help users check model outputs "
        "against original contracts, transcripts and technical documents."
    )

    r.section("Technical skills")
    for category, skills in [
        ("Languages and APIs", "Python, SQL, JavaScript, FastAPI, Flask, REST APIs"),
        ("AI and NLP", "LangGraph, BioClinicalBERT, Gemini, Gemma, Llama, Mistral, OCR"),
        ("Search and storage", "Pinecone, ChromaDB, SQLite, BM25, vector embeddings"),
        ("Development", "Git, Docker, Next.js, Streamlit, CI/CD"),
    ]:
        x = r.text(category, 9.9, "Bold")
        r.text("  |  " + skills, 9.9, offset=x)
        r.y += 14

    r.section("Professional experience")
    r.job("AI Developer  |  Uncia Technologies", "Nov 2026 - Present", [
        "Develop Pulse, an internal AI platform that carries project requirements from signed "
        "agreements through sales, onboarding and delivery.",
        "Built a document reader that extracts scope, pricing and delivery dates. Each field links "
        "to its source clause so sales can verify it before handoff.",
        "Present daily demos to leadership and turn feedback into tested features for Friday releases.",
    ])
    r.job("AI Engineer  |  Jan Elaaj", "Dec 2024 - Jul 2025", [
        "Used BioClinicalBERT to identify symptoms in mental health conversations and structure "
        "them for follow-up questions.",
        "Built a Pinecone retrieval pipeline to find relevant passages from earlier sessions.",
        "Integrated Gemini with the retrieved passages so follow-up questions could refer to "
        "specific symptoms mentioned in earlier conversations.",
    ])
    r.job("AI Engineer Intern  |  Qapp.ai", "Jun 2024 - Sep 2024", [
        "Cut agent development time by an estimated 90% with a drag-and-drop editor for "
        "connecting large language models (LLMs) to tools.",
        "Developed APIs for video analysis and automated interview workflows.",
        "Built a deployment console so users could launch Llama 3.1 and Mistral from a browser.",
    ])

    r.section("Education")
    r.entry("Indian Institute of Technology Madras (IIT Madras)", "Dec 2025")
    r.text("Bachelor of Science in Data Science and Applications", 10.1)
    r.y += 16

    r.section("Publications")
    r.text("The Impact of AI Educational Tools on Cognitive Processes: A Systematic Review", 10, "Bold",
           url="https://ieeexplore.ieee.org/document/11735829")
    r.y += 15
    r.text("IEEE, IC-SIT 2026  |  Reviewed 25 studies on AI-assisted learning.", 9.9, color=MUTED)
    r.y += 20
    r.text("Beyond Words: Multimodal Approach to Teletherapy Using Eye Gaze and Facial Expressions",
           9.9, "Bold", url="https://doi.org/10.1201/9781003731689-3")
    r.y += 15
    r.text("CRC Press  |  Book chapter on nonverbal cues in remote therapy.", 9.9, color=MUTED)
    r.y += 15
    r.end_page()

    r.text("Selected Projects", 21, "Bold")
    r.y += 30
    r.text("github.com/Rana-Tigrina", 10.5, color=TEAL, url=GITHUB)
    r.y += 28

    r.project("UrjaLens | Industrial electricity bill auditor",
              "UrjaLens-AI-Electricity-Bill-Auditor-for-Indian-MSMEs",
              "Python, FastAPI, Docling, LangGraph, ChromaDB", [
        "Built a local optical character recognition (OCR) workflow that lets users check extracted "
        "meter readings and demand values against the original bill.",
        "Used decimal arithmetic to recalculate 4 charges on Delhi industrial bills covering "
        "energy, fixed demand, excess demand and time-of-day adjustments.",
        "Flagged an INR 750 difference on a synthetic bill by comparing the billed INR 33,300 with "
        "the calculated INR 32,550. Linked the finding to the tariff rule.",
    ])
    r.project("Claimline | Medical claim review", "AI-healthcare-claims-auditor",
              "Python, local LLM inference, contract extraction, rule engines", [
        "Built 5 agents sharing one local model to read payer terms, compile rules, examine draft "
        "claims, review pricing and propose corrections before submission.",
        "Linked each flagged charge to the relevant contract clause so a biller could verify missing "
        "evidence and rerun the review.",
        "Replayed 1,000 public Texas billing lines under a simplified fee rule for one procedure. "
        "The system priced 956 lines and held 44 for review.",
    ])
    r.project("Document Q&A | Multimodal search", "Multimodal-QnA-Rag",
              "Python, FastAPI, Docling, RapidOCR, ChromaDB, BM25, Next.js", [
        "Extracted searchable text, tables and page layouts from PDFs and scanned images locally. "
        "Added web page ingestion to the same question-answering workflow.",
        "Combined BM25 keyword matches with 384-dimensional MiniLM embeddings using "
        "reciprocal rank fusion to retrieve exact terms and related phrases.",
        "Enabled users to switch between local inference with llama.cpp and cloud inference "
        "with Groq while keeping source excerpts visible for each answer.",
    ])
    r.project("Therapy Notes | Speech transcription and documentation", "AI-Therpy-Notes-Maker",
              "Python, Flask, CrisperWhisper, Gemini, Gemma, Docker", [
        "Connected a Flask API to 2 speech recognition backends for recordings and microphone "
        "dictation. Used CrisperWhisper locally and Gemini in the cloud.",
        "Separated transcription from note generation so clinicians could compare each "
        "draft with the verbatim transcript.",
        "Added a verification pass before review and exported structured notes as JSON "
        "and formatted Word documents.",
    ])
    r.project("Civic RTI | Public records request drafting", "RTI-RAG",
              "Python, FastAPI, SQLite, BM25, Streamlit", [
        "Routed 5 types of civic complaints across 4 cities using municipal rules, including "
        "a separate route to the Delhi Jal Board for water and sewerage issues.",
        "Used BM25 to retrieve statutory references from SQLite and implemented fee "
        "and deadline calculations without external model calls.",
        "Generated Right to Information (RTI) requests and first appeals through a REST API, "
        "command-line tool and Streamlit interface, leaving unknown details for applicants to fill in.",
    ])
    r.end_page()
    r.canvas.save()


if __name__ == "__main__":
    build()
