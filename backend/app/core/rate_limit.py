from __future__ import annotations

import time
from collections import defaultdict, deque
from threading import Lock
from fastapi import HTTPException, status


class SlidingWindowRateLimiter:
    """Thread-safe per-user sliding window rate limiter for AI endpoints."""

    def __init__(self, max_requests: int = 20, window_seconds: int = 60) -> None:
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._buckets: dict[str, deque[float]] = defaultdict(deque)
        self._lock = Lock()

    def check(self, key: str) -> None:
        now = time.monotonic()
        cutoff = now - self.window_seconds
        with self._lock:
            dq = self._buckets[key]
            while dq and dq[0] <= cutoff:
                dq.popleft()
            if len(dq) >= self.max_requests:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail=f"Rate limit exceeded ({self.max_requests} requests per {self.window_seconds}s). Please wait before retrying.",
                )
            dq.append(now)


ai_rate_limiter = SlidingWindowRateLimiter(max_requests=20, window_seconds=60)
