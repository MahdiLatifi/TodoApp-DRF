from rest_framework import viewsets, status
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.decorators import action
from django.shortcuts import get_object_or_404

from .serializers import TodoSerializer
from .permissions import IsAuthorOrReadOnly
from ...models import Todo


class TodoAPIViewSet(viewsets.ModelViewSet):
    serializer_class = TodoSerializer
    permission_classes = [IsAuthenticated, IsAuthorOrReadOnly]

    def get_queryset(self):
        user = self.request.user
        return Todo.objects.filter(user=user)

    @action(detail=True, methods=['patch'])
    def toggle(self, request, pk=None):
        todo = get_object_or_404(Todo, pk=pk)
        todo.is_complete = not todo.is_complete
        todo.save()
        serializer = self.serializer_class(todo)
        return Response(serializer.data, status=status.HTTP_200_OK)
