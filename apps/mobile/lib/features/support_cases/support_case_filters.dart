import 'package:flutter/material.dart';

List<DropdownMenuItem<String>> supportCaseFilterItems(List<String> values) => [
  const DropdownMenuItem(value: 'ALL', child: Text('All')),
  for (final value in values)
    DropdownMenuItem(value: value, child: Text(value)),
];
