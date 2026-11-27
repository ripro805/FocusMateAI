from django.urls import path
from .views import (
    ScheduledBlockListCreateView,
    ScheduledBlockDetailView,
    GenerateSmartScheduleView,
    ApproveScheduleBlocksView,
    ImportCoachPlanToScheduleView,
    ExportICSView,
    ImportICSView,
)

urlpatterns = [
    path('blocks/', ScheduledBlockListCreateView.as_view(), name='scheduling-blocks'),
    path('blocks/<uuid:pk>/', ScheduledBlockDetailView.as_view(), name='scheduling-block-detail'),
    path('generate/', GenerateSmartScheduleView.as_view(), name='scheduling-generate'),
    path('approve/', ApproveScheduleBlocksView.as_view(), name='scheduling-approve'),
    path('from-weekly-plan/', ImportCoachPlanToScheduleView.as_view(), name='scheduling-from-weekly-plan'),
    path('export.ics', ExportICSView.as_view(), name='scheduling-export-ics'),
    path('import-ics/', ImportICSView.as_view(), name='scheduling-import-ics'),
]
