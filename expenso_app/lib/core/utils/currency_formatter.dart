import 'package:intl/intl.dart';

class CurrencyFormatter {
  static final _formatter = NumberFormat.currency(
    locale: 'en_IN',
    symbol: '₹',
    decimalDigits: 2,
  );

  static String format(double amount) => _formatter.format(amount);

  static String formatString(String amount) {
    final value = double.tryParse(amount) ?? 0.0;
    return format(value);
  }
}
