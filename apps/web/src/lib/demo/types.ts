export type DemoRole = 'customer' | 'procurer' | 'admin' | 'superadmin';
export type DemoSection = 'overview' | 'lists' | 'orders' | 'messages' | 'support' |
	'coverage' | 'applications' | 'staff' | 'audit' | 'profile' | 'notifications' | 'discovery' | 'quotations' | 'earnings';
export type DemoAccount = { role: DemoRole; name: string; email: string; title: string };
export type DemoOrder = {
	id: string; title: string; customer: string; procurer: string;
	status: 'Requested' | 'Shopping' | 'Delivering' | 'Delivered';
	totalMinor: number; address: string; items: { name: string; quantity: number }[];
};
export type DemoList = { id: string; title: string; items: { name: string; quantity: number }[] };
export type DemoMessage = { id: string; text: string; from: 'you' | 'partner'; time: string };
export type DemoTicket = { id: string; subject: string; status: 'Open' | 'Resolved'; detail: string };
export type DemoApplication = { id: string; name: string; location: string; status: 'Pending' | 'Approved' | 'Declined' };
export type DemoData = {
	version: 1;
	lists: DemoList[];
	orders: DemoOrder[];
	messages: DemoMessage[];
	tickets: DemoTicket[];
	applications: DemoApplication[];
	notifications: { id: string; text: string; read: boolean }[];
	zones: { id: string; area: string; active: boolean }[];
	profiles: Record<DemoRole, { name: string; phone: string; address: string }>;
	available: boolean;
	staff: { id: string; name: string; role: string; active: boolean }[];
	audit: { id: string; text: string; time: string }[];
};
