String? convertNgnAmountToMinorUnits(String value) {
  final match = RegExp(
    r'^(0|[1-9]\d{0,15})(?:\.(\d{1,2}))?$',
  ).firstMatch(value.trim());
  if (match == null) return null;
  final whole = BigInt.parse(match.group(1)!);
  final fraction = BigInt.parse((match.group(2) ?? '').padRight(2, '0'));
  final minor = whole * BigInt.from(100) + fraction;
  if (minor > BigInt.parse('999999999999999999')) return null;
  return minor.toString();
}

bool isShoppingListQuantityValid(String value) {
  final match = RegExp(
    r'^(0|[1-9]\d{0,5})(?:\.(\d{1,3}))?$',
  ).firstMatch(value.trim());
  if (match == null) return false;
  final whole = BigInt.parse(match.group(1)!);
  final fraction = BigInt.parse((match.group(2) ?? '').padRight(3, '0'));
  return whole * BigInt.from(1000) + fraction > BigInt.zero;
}

String formatNgnMinorUnits(String value) {
  if (!RegExp(r'^(0|[1-9]\d{0,17})$').hasMatch(value)) return 'NGN unavailable';
  final amount = BigInt.parse(value);
  final whole = (amount ~/ BigInt.from(100)).toString();
  final grouped = whole.replaceAllMapped(
    RegExp(r'\B(?=(\d{3})+(?!\d))'),
    (_) => ',',
  );
  final fraction = (amount % BigInt.from(100)).toString().padLeft(2, '0');
  return 'NGN $grouped.$fraction';
}
