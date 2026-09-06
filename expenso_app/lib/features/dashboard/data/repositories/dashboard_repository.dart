import '../../../../core/constants/api_constants.dart';
import '../../../../core/network/dio_client.dart';
import '../models/dashboard_model.dart';

class DashboardRepository {
  Future<DashboardData> getDashboard() async {
    final response = await DioClient.get(ApiConstants.dashboard);
    return DashboardData.fromJson((response.data as Map<String, dynamic>)['data'] as Map<String, dynamic>);
  }
}
