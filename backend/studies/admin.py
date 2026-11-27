from django.contrib import admin
from .models import Subject, StudyTask, Subtask, TaskChecklistItem, StudySession

admin.site.register(Subject)
admin.site.register(StudyTask)
admin.site.register(Subtask)
admin.site.register(TaskChecklistItem)
admin.site.register(StudySession)
