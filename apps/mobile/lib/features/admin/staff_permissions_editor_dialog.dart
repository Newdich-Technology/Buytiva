import 'package:flutter/material.dart';

typedef StaffPermissionSelection = ({
  List<String> permissionCodes,
  String reason,
});

Future<StaffPermissionSelection?> showStaffPermissionsEditorDialog({
  required BuildContext context,
  required String displayName,
  required List<String> permissionCodes,
  required List<String> selectedCodes,
}) => showDialog<StaffPermissionSelection>(
  context: context,
  builder: (_) => StaffPermissionsEditorDialog(
    displayName: displayName,
    permissionCodes: permissionCodes,
    selectedCodes: selectedCodes,
  ),
);

class StaffPermissionsEditorDialog extends StatefulWidget {
  const StaffPermissionsEditorDialog({
    required this.displayName,
    required this.permissionCodes,
    required this.selectedCodes,
    super.key,
  });

  final String displayName;
  final List<String> permissionCodes;
  final List<String> selectedCodes;

  @override
  State<StaffPermissionsEditorDialog> createState() =>
      _StaffPermissionsEditorDialogState();
}

class _StaffPermissionsEditorDialogState
    extends State<StaffPermissionsEditorDialog> {
  final _reasonController = TextEditingController();
  final _formKey = GlobalKey<FormState>();
  late final Set<String> _selected;

  @override
  void initState() {
    super.initState();
    _selected = widget.selectedCodes
        .where(widget.permissionCodes.contains)
        .toSet();
  }

  @override
  void dispose() {
    _reasonController.dispose();
    super.dispose();
  }

  void _save() {
    if (!_formKey.currentState!.validate()) return;
    if (!_selected.every(widget.permissionCodes.contains)) return;
    Navigator.pop(context, (
      permissionCodes: _selected.toList(),
      reason: _reasonController.text.trim(),
    ));
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
    title: const Text('Edit staff permissions'),
    scrollable: true,
    content: SizedBox(
      width: 440,
      child: Form(
        key: _formKey,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Permissions for ${widget.displayName}'),
            const SizedBox(height: 8),
            for (final code in widget.permissionCodes)
              CheckboxListTile(
                contentPadding: EdgeInsets.zero,
                title: Text(code),
                value: _selected.contains(code),
                onChanged: (checked) => setState(() {
                  if (checked == true) {
                    _selected.add(code);
                  } else {
                    _selected.remove(code);
                  }
                }),
              ),
            TextFormField(
              controller: _reasonController,
              minLines: 1,
              maxLines: 3,
              maxLength: 1000,
              decoration: const InputDecoration(
                labelText: 'Reason for permission change',
              ),
              validator: (value) {
                if ((value?.trim().length ?? 0) < 8) {
                  return 'Enter a reason of at least 8 characters.';
                }
                return null;
              },
            ),
          ],
        ),
      ),
    ),
    actions: [
      TextButton(
        onPressed: () => Navigator.pop(context),
        child: const Text('Cancel'),
      ),
      FilledButton(onPressed: _save, child: const Text('Save permissions')),
    ],
  );
}
