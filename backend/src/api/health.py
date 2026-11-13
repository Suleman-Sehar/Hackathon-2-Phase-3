from fastapi import APIRouter
from typing import Dict

router = APIRouter()


@router.get("", include_in_schema=False)
@router.get("/", response_model=Dict[str, str])
async def health_check() -> Dict[str, str]:
    """Health check endpoint to verify the API is running."""
    return {"status": "healthy", "message": "Todo API is running"}