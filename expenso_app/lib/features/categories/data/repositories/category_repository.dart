import '../../../../core/constants/api_constants.dart';
import '../../../../core/network/dio_client.dart';
import '../models/category_model.dart';

class CategoryRepository {
  Future<List<CategoryModel>> getCategories({bool? isActive}) async {
    final params = <String, dynamic>{};
    if (isActive != null) params['is_active'] = isActive ? '1' : '0';

    final response = await DioClient.get(ApiConstants.categories, queryParameters: params.isEmpty ? null : params);
    final data     = response.data as Map<String, dynamic>;
    final list     = data['data'] as List;
    return list.map((e) => CategoryModel.fromJson(e as Map<String, dynamic>)).toList();
  }

  Future<CategoryModel> createCategory({
    required String name,
    required String icon,
    required String color,
  }) async {
    final response = await DioClient.post(ApiConstants.categories, data: {'name': name, 'icon': icon, 'color': color});
    return CategoryModel.fromJson((response.data as Map<String, dynamic>)['data'] as Map<String, dynamic>);
  }

  Future<CategoryModel> updateCategory(int id, {String? name, String? icon, String? color}) async {
    final body = <String, dynamic>{};
    if (name  != null) body['name']  = name;
    if (icon  != null) body['icon']  = icon;
    if (color != null) body['color'] = color;
    final response = await DioClient.put(ApiConstants.categoryById(id), data: body);
    return CategoryModel.fromJson((response.data as Map<String, dynamic>)['data'] as Map<String, dynamic>);
  }

  Future<void> deleteCategory(int id) async {
    await DioClient.delete(ApiConstants.categoryById(id));
  }

  Future<CategoryModel> toggleCategory(int id) async {
    final response = await DioClient.patch(ApiConstants.categoryToggle(id));
    return CategoryModel.fromJson((response.data as Map<String, dynamic>)['data'] as Map<String, dynamic>);
  }
}
