import type { DemoAccount, DemoData, DemoRole, DemoSection } from './types';

export const demoPassword = 'BuytivaDemo2026!';
export const demoAccounts: DemoAccount[] = [
	{ role: 'customer', name: 'Ada Okafor', email: 'customer@demo.buytiva.test', title: 'Customer' },
	{ role: 'procurer', name: 'Tomi Bello', email: 'procurer@demo.buytiva.test', title: 'Procurer' },
	{ role: 'admin', name: 'Zara Musa', email: 'admin@demo.buytiva.test', title: 'Admin' },
	{ role: 'superadmin', name: 'Sam Adeyemi', email: 'superadmin@demo.buytiva.test', title: 'Super Admin' }
];

export const demoNavigation: Record<DemoRole, { id: DemoSection; label: string }[]> = {
	customer: [
		{ id: 'overview', label: 'Overview' }, { id: 'lists', label: 'Shopping lists' },
		{ id: 'discovery', label: 'Find a procurer' }, { id: 'quotations', label: 'Quotations' },
		{ id: 'orders', label: 'My orders' }, { id: 'messages', label: 'Messages' },
		{ id: 'support', label: 'Support' }, { id: 'notifications', label: 'Notifications' }, { id: 'profile', label: 'Profile & address' }
	],
	procurer: [
		{ id: 'overview', label: 'Overview' }, { id: 'orders', label: 'Shopping requests' },
		{ id: 'quotations', label: 'Quotations' }, { id: 'earnings', label: 'Earnings preview' },
		{ id: 'coverage', label: 'Coverage & availability' }, { id: 'messages', label: 'Messages' },
		{ id: 'support', label: 'Support' }, { id: 'notifications', label: 'Notifications' }, { id: 'profile', label: 'Profile' }
	],
	admin: [
		{ id: 'overview', label: 'Overview' }, { id: 'applications', label: 'Applications' },
		{ id: 'orders', label: 'Orders' }, { id: 'support', label: 'Support queue' },
		{ id: 'notifications', label: 'Notifications' }, { id: 'profile', label: 'Profile' }
	],
	superadmin: [
		{ id: 'overview', label: 'Overview' }, { id: 'applications', label: 'Applications' },
		{ id: 'orders', label: 'Orders' }, { id: 'support', label: 'Support queue' },
		{ id: 'staff', label: 'Staff' }, { id: 'audit', label: 'Audit trail' }, { id: 'profile', label: 'Profile' }
	]
};

export function createDemoData(): DemoData {
	return {
		version: 1,
		lists: [
			{ id: 'list-1', title: 'Weekend essentials', items: [{ name: 'Ofada rice (2 kg)', quantity: 1 }, { name: 'Fresh tomatoes basket', quantity: 2 }] },
			{ id: 'list-2', title: 'Office pantry', items: [{ name: 'Tea bags (box)', quantity: 3 }, { name: 'Oat milk (1 litre)', quantity: 4 }] }
		],
		orders: [
			{ id: 'BT-1042', title: 'Weekly market shop', customer: 'Ada Okafor', procurer: 'Tomi Bello', status: 'Shopping',
				totalMinor: 2850000, address: '12 Demo Crescent, Ikeja, Lagos', items: [{ name: 'Ofada rice (2 kg)', quantity: 1 }, { name: 'Fresh tomatoes basket', quantity: 2 }] },
			{ id: 'BT-1043', title: 'Office pantry restock', customer: 'Ada Okafor', procurer: 'Tomi Bello', status: 'Requested',
				totalMinor: 1740000, address: '8 Sample Avenue, Yaba, Lagos', items: [{ name: 'Tea bags (box)', quantity: 3 }, { name: 'Oat milk (1 litre)', quantity: 4 }] },
			{ id: 'BT-1038', title: 'Fresh fruit delivery', customer: 'Ada Okafor', procurer: 'Tomi Bello', status: 'Delivered',
				totalMinor: 960000, address: '12 Demo Crescent, Ikeja, Lagos', items: [{ name: 'Bananas bunch', quantity: 2 }, { name: 'Oranges bag', quantity: 1 }] }
		],
		messages: [{ id: 'msg-1', text: 'I am at the market. Would you prefer the small tomato basket?', from: 'partner', time: '09:41' }],
		tickets: [{ id: 'SUP-201', subject: 'Update delivery instructions', status: 'Open', detail: 'Please use the side gate for the weekly market shop.' }],
		applications: [
			{ id: 'APP-101', name: 'Femi Adebayo', location: 'Surulere, Lagos', status: 'Pending' },
			{ id: 'APP-102', name: 'Nneka Obi', location: 'Wuse, Abuja', status: 'Pending' },
			{ id: 'APP-103', name: 'Tomi Bello', location: 'Ikeja, Lagos', status: 'Approved' }
		],
		notifications: [
			{ id: 'note-1', text: 'BT-1042 is being shopped. View the order for its sample timeline.', read: false },
			{ id: 'note-2', text: 'Your sample office pantry list is ready to review.', read: false }
		],
		zones: [{ id: 'zone-1', area: 'Ikeja, Lagos', active: true }, { id: 'zone-2', area: 'Yaba, Lagos', active: false }],
		profiles: Object.fromEntries(demoAccounts.map((account) => [account.role, { name: account.name, phone: '', address: '12 Demo Crescent, Ikeja, Lagos' }])) as DemoData['profiles'],
		available: true,
		staff: [{ id: 'staff-1', name: 'Zara Musa', role: 'Admin', active: true }, { id: 'staff-2', name: 'Emeka Nwosu', role: 'Support', active: false }],
		audit: [{ id: 'audit-1', text: 'Demo workspace seeded. No live records were accessed.', time: '09:00' }]
	};
}

export function demoMoney(minor: number) {
	return new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(minor / 100);
}
