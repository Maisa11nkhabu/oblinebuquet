import './About.css';

const FAQS = [
  {
    q: 'Do you deliver same-day?',
    a: 'Yes. Place your order before 13:00 for same-day delivery in selected areas.',
  },
  {
    q: 'Can I customize my order?',
    a: 'Yes. Contact us after checkout with your order ID and required custom notes.',
  },
  {
    q: 'What payment methods are supported?',
    a: 'Card, EFT, cash on delivery, and secure gateway checkout.',
  },
];

function About() {
  return (
    <div className="about-page">
      <h2>About OnlineBouquet</h2>
      <p>
        We create premium floral and gifting experiences for birthdays, weddings, and meaningful
        everyday moments.
      </p>
      <div className="about-card">
        <div className="about-item">
          <i className="fas fa-seedling" />
          <div>
            <h3>Quality Promise</h3>
            <p>Fresh selections and quality checks before dispatch.</p>
          </div>
        </div>
        <div className="about-item">
          <i className="fas fa-shield-alt" />
          <div>
            <h3>Secure Checkout</h3>
            <p>Protected payment flows and trackable orders.</p>
          </div>
        </div>
        <div className="about-item">
          <i className="fas fa-truck" />
          <div>
            <h3>Reliable Delivery</h3>
            <p>Planned delivery slots and active order tracking.</p>
          </div>
        </div>
      </div>

      <section className="faq-block">
        <h3>Frequently asked questions</h3>
        {FAQS.map((item) => (
          <details key={item.q} className="faq-item">
            <summary>{item.q}</summary>
            <p>{item.a}</p>
          </details>
        ))}
      </section>
    </div>
  );
}

export default About;
