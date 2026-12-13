from .base import *  # noqa

DEBUG = False
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
SECURE_SSL_REDIRECT = True
# Проверка здоровья от Render приходит по http внутри сети: без исключения её редиректит
SECURE_REDIRECT_EXEMPT = [r"^api/v1/health/$"]
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
AUTH_COOKIE_SECURE = True
SECURE_HSTS_SECONDS = 31536000

# Neon принимает подключения только по SSL
DATABASES["default"].setdefault("OPTIONS", {})["sslmode"] = "require"  # noqa: F405