from AI.services.parser import DocumentParser
from AI.services.chunker import DocumentChunker
from AI.embeddings.embeddings import get_embedding_model

docs = DocumentParser.parser("E:\ThinkStack\ML5-Sklearn Merged, project 1.pdf")
# print(type(docs))
# print(docs[0].page_content)
# print(len(docs))

chunks = DocumentChunker.split(docs)

# print(len(chunks))
# print(type(chunks))
# print(chunks[1])


embeddings = get_embedding_model()

vector = embeddings.embed_query("what is you name")

print(vector[:10])
