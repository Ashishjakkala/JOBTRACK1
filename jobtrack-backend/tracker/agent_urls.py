from django.urls import path

from .agent_views import (
    agent_detail,
    update_agent,
    run_agent,
    agent_runs,
    agent_applications,
    execute_agent_application,
    auto_apply_agent,
    agent_resumes,
)


urlpatterns = [

    # ========================================================
    # AGENT CONFIGURATION
    # ========================================================

    path(
        "",
        agent_detail,
        name="agent-detail",
    ),

    path(
        "update/",
        update_agent,
        name="agent-update",
    ),

    path(
        "resumes/",
        agent_resumes,
        name="agent-resumes",
    ),


    # ========================================================
    # AGENT EXECUTION
    # ========================================================

    path(
        "run/",
        run_agent,
        name="agent-run",
    ),

    path(
        "auto-apply/",
        auto_apply_agent,
        name="agent-auto-apply",
    ),


    # ========================================================
    # AGENT HISTORY
    # ========================================================

    path(
        "runs/",
        agent_runs,
        name="agent-runs",
    ),

    path(
        "applications/",
        agent_applications,
        name="agent-applications",
    ),

    path(
        "applications/<int:application_id>/execute/",
        execute_agent_application,
        name="agent-application-execute",
    ),
]