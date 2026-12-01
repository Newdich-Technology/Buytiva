import 'package:flutter/material.dart';

class StaffInvitationForm extends StatelessWidget {
  const StaffInvitationForm({
    required this.emailController,
    required this.nameController,
    required this.reasonController,
    required this.role,
    required this.profile,
    required this.profiles,
    required this.enabled,
    required this.onRoleChanged,
    required this.onProfileChanged,
    required this.onInvite,
    super.key,
  });

  final TextEditingController emailController;
  final TextEditingController nameController;
  final TextEditingController reasonController;
  final String role;
  final String? profile;
  final Map<String, dynamic> profiles;
  final bool enabled;
  final ValueChanged<String> onRoleChanged;
  final ValueChanged<String?> onProfileChanged;
  final VoidCallback onInvite;

  @override
  Widget build(BuildContext context) => Column(
    children: [
      TextField(
        controller: emailController,
        keyboardType: TextInputType.emailAddress,
        decoration: const InputDecoration(labelText: 'Staff email'),
      ),
      TextField(
        controller: nameController,
        decoration: const InputDecoration(labelText: 'Display name'),
      ),
      DropdownButtonFormField<String>(
        initialValue: role,
        items: const [
          DropdownMenuItem(value: 'ADMIN', child: Text('Administrator')),
          DropdownMenuItem(
            value: 'SUPER_ADMIN',
            child: Text('Super Administrator'),
          ),
        ],
        onChanged: enabled ? (value) => onRoleChanged(value ?? 'ADMIN') : null,
        decoration: const InputDecoration(labelText: 'Role'),
      ),
      if (role == 'ADMIN' && profiles.isNotEmpty)
        DropdownButtonFormField<String>(
          initialValue: profile,
          items: profiles.keys
              .map((key) => DropdownMenuItem(value: key, child: Text(key)))
              .toList(),
          onChanged: enabled ? onProfileChanged : null,
          decoration: const InputDecoration(labelText: 'Permission profile'),
        ),
      TextField(
        controller: reasonController,
        minLines: 1,
        maxLines: 3,
        decoration: const InputDecoration(
          labelText: 'Reason for access change',
        ),
      ),
      FilledButton(
        onPressed: enabled ? onInvite : null,
        child: const Text('Send staff invitation'),
      ),
    ],
  );
}
