from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
    TokenVerifyView,
)
from django.urls import path, include
from . import views

app_name = 'api-v1'

urlpatterns = [
    path('signup/', views.RegistrationAPIView.as_view(), name='signup'),

    # jwt
    path('login/', TokenObtainPairView.as_view(), name='jwt-create'),
    path('token/refresh/', TokenRefreshView.as_view(), name='jwt-refresh'),
    path('verify/', TokenVerifyView.as_view(), name='jwt-verify'),

    path('profile/', views.UserAPIView.as_view(), name='user'),
]
