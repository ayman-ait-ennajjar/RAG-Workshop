from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, UploadFile, File
from .rag_pipeline import ingest_pdf, build_qa_chain

app = FastAPI()

@app.get("/")
def home():
    return {"message": "RAG backend is working!"}

@app.post("/ingest")
async def ingest(file: UploadFile = File(...)):
    pdf_path = f"uploaded.pdf"
    with open(pdf_path, "wb") as f:
        f.write(await file.read())
    # This step is critical: it triggers the PDF loading, splitting, embedding, and storage in Pinecone.
    ingest_pdf(pdf_path)
    return {"status": "PDF ingested"}

@app.post("/ask")
async def ask(question: str):
    # This step retrieves the vectorstore and sets up the Azure Chat OpenAI LLM.
    chain = build_qa_chain()
    # This invokes the chain to retrieve context and generate the final answer.
    response = chain(question)
    return {"answer": response.content}