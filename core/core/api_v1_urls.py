from django.urls import path, include

urlpatterns = [
    path('todos/', include('todo.api.v1.urls')),
    # path('auth/', include('accounts.api.v1.urls')),
]
