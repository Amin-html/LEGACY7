from django.conf import settings
from django.contrib import admin
from django.urls import include, path, re_path
from django.views.static import serve

from apps.common.views import health

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/v1/health/", health, name="health"),
    path("api/v1/", include("apps.accounts.urls")),
    path("api/v1/", include("apps.contests.urls")),
    path("api/v1/", include("apps.submissions.urls")),
    path("api/v1/", include("apps.judging.urls")),
    path("api/v1/", include("apps.leaderboard.urls")),
    path("api/v1/", include("apps.notifications.urls")),
    # Публичные файлы (обложки). Приватные работы лежат в другом каталоге и сюда не попадают.
    # Для пилота этого достаточно, для нагрузки файлы выносят в объектное хранилище.
    re_path(r"^media/(?P<path>.*)$", serve, {"document_root": settings.MEDIA_ROOT}),
]