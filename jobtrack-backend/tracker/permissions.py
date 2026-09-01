from rest_framework.permissions import BasePermission


class IsJobTrackAdmin(BasePermission):
    """
    Allows access only to JobTrack administrators.

    Django staff users and superusers are treated as admins.
    """

    message = "You do not have permission to access the JobTrack admin area."

    def has_permission(self, request, view):
        user = request.user

        return (
            user
            and user.is_authenticated
            and (
                user.is_staff
                or user.is_superuser
            )
        )