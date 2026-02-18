const mobileMenu = document.getElementById('mobile-menu');
const navbarMenu = document.querySelector('.navbar__menu');

if (mobileMenu && navbarMenu) {
	mobileMenu.addEventListener('click', () => {
		mobileMenu.classList.toggle('active');
		navbarMenu.classList.toggle('active');
	});
}

document.addEventListener('DOMContentLoaded', () => {
	const form = document.getElementById('quoteForm');
	if (!form) return;

	form.addEventListener('submit', async function (e) {
		e.preventDefault();

		const data = Object.fromEntries(new FormData(this).entries());
		try {
			const res = await fetch(this.action || '/send-quote', {
				method: this.method || 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(data),
			});

			if (res.ok) {
				alert('Request sent — thank you! I will reply within 24 hours.');
				form.reset();
			} else {
				const text = await res.text();
				console.error('Send error', text);
				alert('Failed to send request. Check console for details.');
			}
		} catch (err) {
			console.error('Network error', err);
			alert('Failed to send request. Check console for details.');
		}
	});
});
