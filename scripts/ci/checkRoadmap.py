#!/usr/bin/env python3
"""Validate roadmap metadata, issue mappings, dependencies, and backlog coverage."""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CHECKLIST = ROOT / 'docs/roadmap/feature-checklist.json'
BACKLOG = ROOT / 'docs/roadmap/IMPLEMENTATION_BACKLOG.md'
STATUSES = {
    'Missing',
    'In progress',
    'Implemented but untested',
    'Tested in isolation',
    'Integrated and verified',
    'Externally blocked',
}
PRIORITIES = {'P0', 'P1', 'P2'}
REQUIRED_FIELDS = {
    'id',
    'title',
    'priority',
    'status',
    'dependsOn',
    'issue',
    'acceptance',
}
BACKLOG_FIELDS = (
    'Priority / dependencies',
    'Scope',
    'Implementation checklist',
    'Tests and security',
    'Acceptance',
    'Status / evidence',
    'PR / blockers',
)


def main():
    checklist = json.loads(CHECKLIST.read_text())
    packages = checklist['workPackages']
    expected_ids = [f'WP-{number:02d}' for number in range(23)]
    package_ids = [package.get('id') for package in packages]
    if package_ids != expected_ids:
        raise ValueError('Work packages must be unique and ordered from WP-00 through WP-22')

    backlog = BACKLOG.read_text()
    package_map = {package['id']: package for package in packages}
    issue_numbers = set()
    for package in packages:
        if set(package) != REQUIRED_FIELDS:
            raise ValueError(f"Unexpected checklist fields for {package['id']}")
        if package['priority'] not in PRIORITIES or package['status'] not in STATUSES:
            raise ValueError(f"Invalid priority/status for {package['id']}")
        if not isinstance(package['acceptance'], str) or not package['acceptance'].strip():
            raise ValueError(f"Missing acceptance criteria for {package['id']}")
        dependencies = package['dependsOn']
        if not isinstance(dependencies, list) or len(dependencies) != len(set(dependencies)):
            raise ValueError(f"Invalid dependency list for {package['id']}")
        if package['id'] in dependencies or any(dependency not in package_map for dependency in dependencies):
            raise ValueError(f"Unknown or self dependency for {package['id']}")
        issue = package['issue']
        if package['id'] == 'WP-00':
            if issue is not None:
                raise ValueError('WP-00 is the active delivery package and must not reference a future issue')
        elif not isinstance(issue, int) or issue < 1 or issue in issue_numbers:
            raise ValueError(f"Invalid or duplicate issue number for {package['id']}")
        else:
            issue_numbers.add(issue)

        heading = f"## {package['id']} — {package['title']}"
        section_start = next(
            (index for index, line in enumerate(backlog.splitlines()) if line.startswith(heading)),
            None,
        )
        if section_start is None:
            raise ValueError(f"Missing backlog section: {package['id']}")
        section = '\n'.join(backlog.splitlines()[section_start:])
        if any(f'**{field}:**' not in section.split('\n## ', 1)[0] for field in BACKLOG_FIELDS):
            raise ValueError(f"Incomplete backlog fields for {package['id']}")
        if package['issue'] is not None and f"/{package['issue']})" not in section.split('\n## ', 1)[0]:
            raise ValueError(f"Backlog issue link missing for {package['id']}")

    visited = set()
    visiting = set()

    def visit(package_id):
        if package_id in visiting:
            raise ValueError(f'Circular dependency includes {package_id}')
        if package_id in visited:
            return
        visiting.add(package_id)
        for dependency in package_map[package_id]['dependsOn']:
            visit(dependency)
        visiting.remove(package_id)
        visited.add(package_id)

    for package_id in package_ids:
        visit(package_id)
    print(f'Roadmap metadata and backlog coverage checked for {len(packages)} work packages.')


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError, KeyError, json.JSONDecodeError) as error:
        print(f'Roadmap check failed: {error}', file=sys.stderr)
        sys.exit(1)
