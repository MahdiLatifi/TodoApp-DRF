from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated

from .serializers import TodoSerializer
from ...models import Todo


class TodoAPIViewSet(viewsets.ModelViewSet):
    serializer_class = TodoSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        return Todo.objects.filter(user=user)
