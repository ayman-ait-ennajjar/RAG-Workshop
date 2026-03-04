from dotenv import load_dotenv

load_dotenv()



import os

from langchain_text_splitters import RecursiveCharacterTextSplitter

from langchain_community.document_loaders import PyPDFLoader

from langchain_pinecone import PineconeVectorStore

from pinecone import Pinecone

from langchain_openai import AzureOpenAIEmbeddings, AzureChatOpenAI



# Load env

AZURE_OPENAI_API_KEY = os.getenv("AZURE_OPENAI_API_KEY")

AZURE_OPENAI_ENDPOINT = os.getenv("AZURE_OPENAI_ENDPOINT")

CHAT_DEPLOYMENT = os.getenv("AZURE_OPENAI_CHAT_DEPLOYMENT")

EMBED_DEPLOYMENT = os.getenv("AZURE_OPENAI_EMBED_DEPLOYMENT")



PINECONE_API_KEY = os.getenv("PINECONE_API_KEY")

PINECONE_INDEX_NAME = os.getenv("PINECONE_INDEX_NAME")

PINECONE_NAMESPACE = os.getenv("PINECONE_NAMESPACE")



# Pinecone

pc = Pinecone(api_key=PINECONE_API_KEY)

index = pc.Index(PINECONE_INDEX_NAME)



# Azure embeddings

embeddings = AzureOpenAIEmbeddings(

    api_key=os.getenv("AZURE_OPENAI_API_KEY"),

    azure_endpoint=os.getenv("AZURE_OPENAI_ENDPOINT"),

    azure_deployment=os.getenv("AZURE_EMBEDDING_DEPLOYMENT"),

    api_version=os.getenv("AZURE_OPENAI_API_VERSION")

)





def ingest_pdf(pdf_path):

    loader = PyPDFLoader(pdf_path)

    docs = loader.load()



    splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200)

    chunks = splitter.split_documents(docs)



    PineconeVectorStore.from_documents(

        chunks,

        embedding=embeddings,

        index_name=PINECONE_INDEX_NAME,

        namespace=PINECONE_NAMESPACE

    )





def build_qa_chain():

    vectorstore = PineconeVectorStore(

        index_name=PINECONE_INDEX_NAME,

        namespace=PINECONE_NAMESPACE,

        embedding=embeddings

    )



    retriever = vectorstore.as_retriever()



    llm = AzureChatOpenAI(

    api_key=os.getenv("AZURE_OPENAI_API_KEY"),

    azure_endpoint=os.getenv("AZURE_OPENAI_ENDPOINT"),

    azure_deployment=os.getenv("AZURE_CHAT_DEPLOYMENT"),

    api_version=os.getenv("AZURE_OPENAI_API_VERSION"),

    temperature=1.0

    )





    def chain(query):

        docs = retriever.get_relevant_documents(query)

        context = "\n".join([d.page_content for d in docs])

        answer = llm.invoke(f"Context:\n{context}\n\nQuestion: {query}\nAnswer:")

        return answer



    return chain