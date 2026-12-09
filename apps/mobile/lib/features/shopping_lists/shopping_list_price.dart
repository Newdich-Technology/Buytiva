String formatNairaMinor(String value) {
  if (!RegExp(r'^\d{1,18}$').hasMatch(value)) return 'Invalid amount';
  final normalized = value.padLeft(3, '0');
  final whole = normalized.substring(0, normalized.length - 2);
  final grouped = whole.replaceAllMapped(
    RegExp(r'\B(?=(\d{3})+(?!\d))'),
    (_) => ',',
  );
  return '₦$grouped.${normalized.substring(normalized.length - 2)}';
}

String minorToNairaInput(String value) {
  if (!RegExp(r'^\d{1,18}$').hasMatch(value)) {
    throw const FormatException('The saved unit price is invalid.');
  }
  final normalized = value.padLeft(3, '0');
  return '${normalized.substring(0, normalized.length - 2)}.${normalized.substring(normalized.length - 2)}';
}

String nairaInputToMinor(String value) {
  final normalizedInput = value.trim();
  if (!RegExp(r'^(0|[1-9]\d{0,15})(\.\d{1,2})?$').hasMatch(normalizedInput)) {
    throw const FormatException(
      'Enter an NGN amount with up to 2 decimal places.',
    );
  }
  final parts = normalizedInput.split('.');
  final whole = parts.first;
  final fraction = parts.length == 2 ? parts[1].padRight(2, '0') : '00';
  final minor = '$whole$fraction';
  return minor.replaceFirst(RegExp(r'^0+(?=\d)'), '');
}
