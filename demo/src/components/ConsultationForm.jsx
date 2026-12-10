import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { PRACTICES } from '../data/practicesData';

export default function ConsultationForm({ initialInterest = '' }) {
  const options = [
    ...PRACTICES.filter((p) => p.featured).map((p) => p.title),
    'Mergers & Acquisitions',
    'FinTech & Digital Assets',
    'Semiconductor & High-Tech Incentives',
    'Data Governance & Cybersecurity',
    'ESG & Sustainability',
    'Other legal matters',
  ];

  const defaultInterest = options.includes(initialInterest) ? initialInterest : options[0];

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [interest, setInterest] = useState(defaultInterest);
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <form className="contact-form" onSubmit={handleSubmit}>
      <h3>Request a Consultation</h3>
      <div className="field">
        <label htmlFor="consult-name">Full name</label>
        <input
          id="consult-name"
          autoComplete="name"
          placeholder="Your name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="consult-email">Business email</label>
        <input
          id="consult-email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="consult-interest">How can we help?</label>
        <select
          id="consult-interest"
          value={interest}
          onChange={(e) => setInterest(e.target.value)}
        >
          {options.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="consult-message">Tell us about your business</label>
        <textarea
          id="consult-message"
          rows={3}
          placeholder="Briefly describe your enquiry."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </div>
      <button type="submit" className="btn" style={{ width: '100%' }}>
        Request Consultation <ArrowUpRight size={15} />
      </button>

      {submitted && (
        <div className="form-feedback" role="status">
          Thank you, {name || 'Client'}. Your enquiry regarding <strong>{interest}</strong> has been formatted in this preview. For immediate assistance, please contact <strong>mitlawfirm.office@gmail.com</strong> or <strong>anhtuan.ulaw@gmail.com</strong>.
        </div>
      )}

      <p className="note" style={{ marginTop: 12 }}>
        Design preview demonstration. Direct enquiries may also be sent to our Ho Chi Minh City office.
      </p>
    </form>
  );
}
