import 'package:buytiva_mobile/features/shopping_lists/shopping_list_money.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('converts NGN amounts to minor units exactly within the API bound', () {
    expect(convertNgnAmountToMinorUnits('12.34'), '1234');
    expect(convertNgnAmountToMinorUnits('0.01'), '1');
    expect(
      convertNgnAmountToMinorUnits('9999999999999999.99'),
      '999999999999999999',
    );
    expect(convertNgnAmountToMinorUnits('12.345'), isNull);
    expect(convertNgnAmountToMinorUnits('10000000000000000'), isNull);
  });

  test('quantity validation matches API precision and positive bounds', () {
    expect(isShoppingListQuantityValid('0.001'), isTrue);
    expect(isShoppingListQuantityValid('100000.001'), isTrue);
    expect(isShoppingListQuantityValid('0'), isFalse);
    expect(isShoppingListQuantityValid('1.0001'), isFalse);
    expect(isShoppingListQuantityValid('1000000'), isFalse);
  });
}
