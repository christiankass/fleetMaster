import re

with open('backend/server.py', 'r', encoding='utf-8') as f:
    content = f.read()

# Add validation exception handler
handler = """
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi import Request
import traceback

@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    body = await request.body()
    print(f"422 ERROR on {request.url}")
    print(f"Body: {body}")
    print(f"Detail: {exc.errors()}")
    return JSONResponse(
        status_code=422,
        content={"detail": exc.errors(), "body": str(body)},
    )
"""

if "validation_exception_handler" not in content:
    content = content.replace("app = FastAPI(", handler + "\n\napp = FastAPI(")

with open('backend/server.py', 'w', encoding='utf-8') as f:
    f.write(content)
