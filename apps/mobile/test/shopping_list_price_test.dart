import 'package:buytiva_mobile/features/shopping_lists/shopping_list_price.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('converts NGN decimal input to normalized integer minor units', () {
    expect(nairaInputToMinor('0.50'), '50');
    expect(nairaInputToMinor('0.00'), '0');
    expect(nairaInputToMinor('1234.50'), '123450');
    expect(() => nairaInputToMinor('1,234.50'), throwsFormatException);
  });

  test('formats minor units without floating-point rounding', () {
    expect(formatNairaMinor('123450'), '₦1,234.50');
    expect(formatNairaMinor('9007199254740993'), '₦90,071,992,547,409.93');
    expect(formatNairaMinor('not-money'), 'Invalid amount');
  });
}
