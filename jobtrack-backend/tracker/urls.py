from rest_framework.routers import DefaultRouter
from django.urls import path, include

from .views import (
    ApplicationViewSet,
    ResumeViewSet,
    ATSAnalysisViewSet,
    NoteViewSet,
    JobListingViewSet,
    GmailHistoryView,
    GmailApplicationEmailView,
    
    
    #====================================
    #admin
    #===================================
    admin_dashboard,
    admin_applications,
    admin_users,
    admin_update_user_status,
    admin_update_user_role,
    admin_subscriptions,
    admin_payments,
    admin_subscription_stats,
    admin_user_detail,
    admin_settings,
    admin_ai_analytics,




    dashboard_stats,
    application_summary,
    gmail_touchpoints,

    google_connect,
    google_callback,
    google_disconnect,

    google_login,
    google_login_callback,

    github_login,
    github_login_callback,

    job_search,
    job_preferences,
    recommended_jobs,
    interview_prep,
    schedule_interview,

    profile,
    change_password,

    password_reset_request,
    password_reset_confirm,

    register,
    gmail_sync_now,
    login,
    verify_email,

    calendar_events,
    update_calendar_event,
    delete_calendar_event,

    # ========================================================
    # SAVED JOBS
    # ========================================================
    saved_jobs,
    save_job,
    unsave_job,
    job_saved_status,

    # ========================================================
    # RESPONSE TRACKING
    # ========================================================
    application_responses,
    create_application_response,
    update_application_response,
    delete_application_response,

    # ========================================================
    # NOTIFICATIONS
    # ========================================================
    notifications,
    mark_notification_read,
    mark_all_notifications_read,
    delete_notification,

    # ========================================================
    # SUBSCRIPTION / PAYMENTS
    # ========================================================
    subscription_status,
    create_payment_order,
    verify_payment,
    cancel_subscription,
    payment_history,
    ai_ats_analysis,
    ai_tailor_resume,
    ai_job_match,
    career_copilot,
    ai_career_insights,
    import_resume,
)


# ============================================================
# ROUTER
# ============================================================

router = DefaultRouter()

router.register(
    "applications",
    ApplicationViewSet,
    basename="application"
)

router.register(
    "resumes",
    ResumeViewSet,
    basename="resume"
)

router.register(
    "ats-analyses",
    ATSAnalysisViewSet,
    basename="ats-analysis"
)

router.register(
    "notes",
    NoteViewSet,
    basename="note"
)

router.register(
    "job-listings",
    JobListingViewSet,
    basename="job-listing"
)


# ============================================================
# URL PATTERNS
# ============================================================

urlpatterns = [

    # ========================================================
    # AUTH
    # ========================================================

    path(
        "auth/register/",
        register,
        name="register"
    ),

    path(
        "auth/login/",
        login,
        name="login"
    ),

    path(
        "auth/verify-email/",
        verify_email,
        name="verify-email"
    ),

    # ========================================================
    # GOOGLE CONNECT
    # ========================================================

    path(
        "auth/google/connect/",
        google_connect,
        name="google-connect"
    ),

    path(
        "auth/google/callback/",
        google_callback,
        name="google-callback"
    ),

    path(
        "auth/google/disconnect/",
        google_disconnect,
        name="google-disconnect"
    ),

    # ========================================================
    # GOOGLE LOGIN
    # ========================================================

    path(
        "auth/google/login/",
        google_login,
        name="google-login"
    ),

    path(
        "auth/google/login/callback/",
        google_login_callback,
        name="google-login-callback"
    ),

    # ========================================================
    # GITHUB LOGIN
    # ========================================================

    path(
        "auth/github/login/",
        github_login,
        name="github-login"
    ),

    path(
        "auth/github/login/callback/",
        github_login_callback,
        name="github-login-callback"
    ),

    # ========================================================
    # PASSWORD
    # ========================================================

    path(
        "auth/password-reset/",
        password_reset_request,
        name="password-reset"
    ),

    path(
        "auth/password-reset/confirm/",
        password_reset_confirm,
        name="password-reset-confirm"
    ),

    # ========================================================
    # DASHBOARD
    # ========================================================

    path(
        "dashboard/stats/",
        dashboard_stats,
        name="dashboard-stats"
    ),

    path(
        "applications/summary/",
        application_summary,
        name="application-summary"
    ),

    # ========================================================
    # GMAIL
    # ========================================================

    path(
        "gmail/history/",
        GmailHistoryView.as_view(),
        name="gmail-history"
    ),

    path(
        "gmail/touchpoints/",
        gmail_touchpoints,
        name="gmail-touchpoints"
    ),

    path(
        "gmail/sync/",
        gmail_sync_now,
        name="gmail-sync"
    ),

    # ========================================================
    # APPLICATION EMAIL
    # ========================================================

    path(
        "applications/<int:application_id>/email/",
        GmailApplicationEmailView.as_view(),
        name="application-email"
    ),

    # ========================================================
    # RESPONSE TRACKING
    # ========================================================

    path(
        "applications/<int:application_id>/responses/",
        application_responses,
        name="application-responses"
    ),

    path(
        "applications/<int:application_id>/responses/create/",
        create_application_response,
        name="create-application-response"
    ),

    path(
        "responses/<int:response_id>/",
        update_application_response,
        name="update-application-response"
    ),

    path(
        "responses/<int:response_id>/delete/",
        delete_application_response,
        name="delete-application-response"
    ),

    # ========================================================
    # JOB SEARCH
    # ========================================================

    path(
        "jobs/search/",
        job_search,
        name="job-search"
    ),

    # ========================================================
    # JOB PREFERENCES / ONBOARDING
    # ========================================================

    path(
        "jobs/preferences/",
        job_preferences,
        name="job-preferences"
    ),

    # ========================================================
    # RECOMMENDED JOBS
    # ========================================================

    path(
        "jobs/recommended/",
        recommended_jobs,
        name="recommended-jobs"
    ),

    # ========================================================
    # SAVED JOBS
    # ========================================================

    path(
        "jobs/saved/",
        saved_jobs,
        name="saved-jobs"
    ),

    path(
        "jobs/<int:job_id>/save/",
        save_job,
        name="save-job"
    ),

    path(
        "jobs/<int:job_id>/unsave/",
        unsave_job,
        name="unsave-job"
    ),

    path(
        "jobs/<int:job_id>/saved/",
        job_saved_status,
        name="job-saved-status"
    ),

    # ========================================================
    # INTERVIEW PREPARATION
    # ========================================================

    path(
        "interview-prep/",
        interview_prep,
        name="interview-prep"
    ),

    # ========================================================
    # GOOGLE CALENDAR
    # ========================================================

    path(
        "calendar/events/",
        calendar_events,
        name="calendar-events"
    ),

    path(
        "calendar/schedule/",
        schedule_interview,
        name="schedule-interview"
    ),

    path(
        "calendar/events/<int:event_id>/",
        update_calendar_event,
        name="update-calendar-event"
    ),

    path(
        "calendar/events/<int:event_id>/delete/",
        delete_calendar_event,
        name="delete-calendar-event"
    ),

    # ========================================================
    # NOTIFICATIONS
    # ========================================================

    path(
        "notifications/",
        notifications,
        name="notifications"
    ),

    path(
        "notifications/<int:notification_id>/read/",
        mark_notification_read,
        name="mark-notification-read"
    ),

    path(
        "notifications/read-all/",
        mark_all_notifications_read,
        name="mark-all-notifications-read"
    ),

    path(
        "notifications/<int:notification_id>/",
        delete_notification,
        name="delete-notification"
    ),

    # ========================================================
    # PROFILE
    # ========================================================

    path(
        "profile/",
        profile,
        name="profile"
    ),

    path(
        "profile/change-password/",
        change_password,
        name="change-password"
    ),

    # ========================================================
    # SUBSCRIPTION / PAYMENTS
    # ========================================================

    # ========================================================
    # AI CAREER INTELLIGENCE
    # ========================================================

    path(
        "jobs/ai-match/",
        ai_job_match,
        name="ai-job-match",
    ),

    path(
        "career/copilot/",
        career_copilot,
        name="career-copilot",
    ),

    path(
        "jobs/ai-insights/",
        ai_career_insights,
        name="ai-career-insights",
    ),

    path(
        "subscription/status/",
        subscription_status,
        name="subscription-status"
    ),

    path(
        "payment/create-order/",
        create_payment_order,
        name="create-payment-order"
    ),

    path(
        "payment/verify/",
        verify_payment,
        name="verify-payment"
    ),

    path(
        "subscription/cancel/",
        cancel_subscription,
        name="cancel-subscription"
    ),

    path(
        "payments/history/",
        payment_history,
        name="payment-history"
    ),

   # ========================================================
   # AI RESUME / ATS
   # ========================================================

    path(
        "resumes/import/",
        import_resume,
        name="resume-import"
    ),

    path(
        "resumes/ai-ats/",
        ai_ats_analysis,
        name="ai-ats-analysis"
    ),

    path(
        "resumes/ai-tailor/",
        ai_tailor_resume,
        name="ai-tailor-resume"
    ),

    # ========================================================
    # ADMIN
    # ========================================================

    path(
        "admin/dashboard/",
        admin_dashboard,
        name="admin-dashboard"
    ),

    path(
        "admin/applications/",
        admin_applications,
        name="admin-applications"
    ),

    path(
        "admin/users/",
        admin_users,
        name="admin-users"
    ),
    path(
        "admin/users/<int:user_id>/",
        admin_user_detail,
        name="admin-user-detail"
    ),
    path(
        "admin/users/<int:user_id>/status/",
        admin_update_user_status,
        name="admin-user-status"
    ),
    path(
        "admin/users/<int:user_id>/role/",
        admin_update_user_role,
        name="admin-user-role"
    ),
    
    path(
        "admin/subscriptions/",
        admin_subscriptions,
        name="admin-subscriptions"
    ),
    path(
        "admin/payments/",
        admin_payments,
        name="admin-payments"
    ),
    path(
        "admin/subscription-stats/",
        admin_subscription_stats,
        name="admin-subscription-stats"
    ),

    path(
        "admin/settings/",
        admin_settings,
        name="admin-settings"
    ),

    path(
        "admin/ai-analytics/",
        admin_ai_analytics,
        name="admin-ai-analytics"
    ),
    path(
        "agent/",
        include("tracker.agent_urls"),
    ),

]

urlpatterns += router.urls