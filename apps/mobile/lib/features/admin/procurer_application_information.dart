import 'package:flutter/material.dart';

class ProcurerApplicationInformation extends StatelessWidget {
  const ProcurerApplicationInformation({super.key, required this.application});

  final Map<String, dynamic> application;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Text(
        '${application['firstName']} ${application['lastName']}',
        style: Theme.of(context).textTheme.headlineSmall,
      ),
      Text('Reference: ${application['publicReference']}'),
      Text('Status: ${application['status']}'),
      Text('Submitted: ${application['submittedAt']}'),
      const Divider(),
      Text('Contact', style: Theme.of(context).textTheme.titleMedium),
      Text(
        '${application['applicantEmail']} · ${application['phone'] ?? 'No phone provided'}',
      ),
      Text(
        '${application['proposedArea'] ?? ''}, ${application['proposedCity']}, ${application['proposedRegion'] ?? ''}, ${application['proposedCountry']}',
      ),
      Text(
        'Categories: ${(application['categories'] as List<dynamic>? ?? []).join(', ')}',
      ),
      Text('Experience: ${application['experience'] ?? 'Not provided'}'),
      const Divider(),
      Text('Verification', style: Theme.of(context).textTheme.titleMedium),
      Text('Email: ${_verificationStatus(application['emailVerifiedAt'])}'),
      Text(
        'Identity: ${_verificationStatus(application['identityVerifiedAt'])}',
      ),
      Text(
        'Compliance: ${_verificationStatus(application['complianceVerifiedAt'])}',
      ),
      const Divider(),
      Text(
        'Application history',
        style: Theme.of(context).textTheme.titleMedium,
      ),
      for (final entry in application['statusHistory'] as List<dynamic>? ?? [])
        ListTile(
          contentPadding: EdgeInsets.zero,
          title: Text(entry['status'] as String),
          subtitle: Text(
            '${entry['createdAt']}${entry['reason'] == null ? '' : '\n${entry['reason']}'}',
          ),
          isThreeLine: entry['reason'] != null,
        ),
    ],
  );

  String _verificationStatus(dynamic timestamp) =>
      timestamp == null ? 'Pending' : 'Verified · $timestamp';
}
