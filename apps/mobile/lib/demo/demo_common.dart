import 'package:flutter/material.dart';

Future<String?> askForDemoText(
  BuildContext context, {
  required String title,
  required String label,
  String initialValue = '',
}) async {
  return showDialog<String>(
    context: context,
    builder: (_) =>
        DemoTextDialog(title: title, label: label, initialValue: initialValue),
  );
}

class DemoTextDialog extends StatefulWidget {
  const DemoTextDialog({
    super.key,
    required this.title,
    required this.label,
    required this.initialValue,
  });
  final String title;
  final String label;
  final String initialValue;

  @override
  State<DemoTextDialog> createState() => _DemoTextDialogState();
}

class _DemoTextDialogState extends State<DemoTextDialog> {
  late final TextEditingController controller = TextEditingController(
    text: widget.initialValue,
  );

  @override
  void dispose() {
    controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
    title: Text(widget.title),
    content: TextField(
      controller: controller,
      autofocus: true,
      maxLength: 120,
      decoration: InputDecoration(labelText: widget.label),
    ),
    actions: [
      TextButton(
        onPressed: () => Navigator.pop(context),
        child: const Text('Cancel'),
      ),
      FilledButton(
        onPressed: () {
          final value = controller.text.trim();
          if (value.isNotEmpty) Navigator.pop(context, value);
        },
        child: const Text('Save locally'),
      ),
    ],
  );
}

class DemoNotice extends StatelessWidget {
  const DemoNotice({super.key});

  @override
  Widget build(BuildContext context) => const Card(
    child: Padding(
      padding: EdgeInsets.all(12),
      child: Text(
        'DEMO · Simulated, offline and temporary. No real orders, messages or payments.',
      ),
    ),
  );
}
