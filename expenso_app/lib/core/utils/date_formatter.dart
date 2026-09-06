import 'package:intl/intl.dart';

class DateFormatter {
  static String formatDate(DateTime date) => DateFormat('dd MMM yyyy').format(date);
  static String formatDateApi(DateTime date) => DateFormat('yyyy-MM-dd').format(date);
  static String formatMonthYear(DateTime date) => DateFormat('MMMM yyyy').format(date);
  static String formatDateTime(DateTime date) => DateFormat('dd MMM yyyy, hh:mm a').format(date);

  static DateTime? parseApiDate(String? dateStr) {
    if (dateStr == null) return null;
    return DateTime.tryParse(dateStr);
  }
}
