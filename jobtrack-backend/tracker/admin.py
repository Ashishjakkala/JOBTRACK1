from django.contrib import admin
from .models import (
    GoogleCredential, Application, Touchpoint,
    PrepPacket, Note, CalendarEvent, JobListing,
)

admin.site.register(Application)
admin.site.register(Touchpoint)
admin.site.register(PrepPacket)
admin.site.register(Note)
admin.site.register(CalendarEvent)
admin.site.register(JobListing)
admin.site.register(GoogleCredential)