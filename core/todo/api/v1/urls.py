from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

app_name = 'api-v1'

router = DefaultRouter()
router.register('', views.TodoViewSet, basename='todos')

urlpatterns = router.urls
