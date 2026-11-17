from django.urls import path
from .views import (
    GamificationMeView,
    XPHistoryView,
    BadgesListView,
    StreakCalendarView,
    RecomputeGamificationView,
    ShareDataView,
)

urlpatterns = [
    path('me/', GamificationMeView.as_view(), name='gamification-me'),
    path('xp-history/', XPHistoryView.as_view(), name='gamification-xp-history'),
    path('badges/', BadgesListView.as_view(), name='gamification-badges'),
    path('streak-calendar/', StreakCalendarView.as_view(), name='gamification-streak-calendar'),
    path('recompute/', RecomputeGamificationView.as_view(), name='gamification-recompute'),
    path('share-data/', ShareDataView.as_view(), name='gamification-share-data'),
]
