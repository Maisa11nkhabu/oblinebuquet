import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from './api';
import { trackEvent } from './lib/appState';
import './Commerce.css';

const LOCAL_REVIEWS_KEY = 'localReviews';

function Reviews() {
  const [reviews, setReviews] = useState([]);
  const [form, setForm] = useState({ name: '', rating: 5, comment: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const getLocalReviews = () => {
    try {
      const stored = localStorage.getItem(LOCAL_REVIEWS_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (_error) {
      return [];
    }
  };

  const loadReviews = useCallback(async () => {
    try {
      const data = await apiRequest('/api/reviews');
      setReviews(data);
      setError('');
      setNotice('');
    } catch (_apiError) {
      const localReviews = getLocalReviews();
      setReviews(localReviews);
      setError('');
      setNotice('Offline mode: showing local reviews.');
    }
  }, []);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const onChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setNotice('');

    try {
      await apiRequest('/api/reviews', {
        method: 'POST',
        body: JSON.stringify({
          name: form.name,
          rating: Number(form.rating),
          comment: form.comment,
        }),
      });

      setForm({ name: '', rating: 5, comment: '' });
      setError('');
      setNotice('Thank you. Your review was submitted.');
      trackEvent('review_submitted', { online: true });
      await loadReviews();
    } catch (_apiError) {
      const localReview = {
        _id: `local-${Date.now()}`,
        name: form.name,
        rating: Number(form.rating),
        comment: form.comment,
        createdAt: new Date().toISOString(),
      };
      const localReviews = [localReview, ...getLocalReviews()].slice(0, 100);
      try {
        localStorage.setItem(LOCAL_REVIEWS_KEY, JSON.stringify(localReviews));
      } catch (_storageError) {
        // Continue with in-memory state even if storage is blocked.
      }
      setReviews(localReviews);
      setForm({ name: '', rating: 5, comment: '' });
      setError('');
      setNotice('Server is unavailable. Your review was saved locally on this device.');
      trackEvent('review_submitted', { online: false });
    } finally {
      setLoading(false);
    }
  };

  const averageRating = reviews.length
    ? (
        reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / reviews.length
      ).toFixed(1)
    : '0.0';

  return (
    <div className="commerce-page reviews-page">
      <div className="reviews-shell">
        <section className="reviews-top">
          <div>
            <h2>Customer Reviews</h2>
            <p>Real feedback from people who bought from OnlineBouquet.</p>
          </div>
          <div className="review-stats">
            <strong>{averageRating}</strong>
            <span>Average rating</span>
            <small>{reviews.length} review(s)</small>
          </div>
        </section>

        <div className="commerce-grid">
          <section className="commerce-card">
            <h3>Leave a review</h3>
            <form className="commerce-form" onSubmit={onSubmit}>
              <input
                name="name"
                placeholder="Your name"
                value={form.name}
                onChange={onChange}
                required
              />
              <select name="rating" value={form.rating} onChange={onChange}>
                <option value={5}>5 - Excellent</option>
                <option value={4}>4 - Good</option>
                <option value={3}>3 - Okay</option>
                <option value={2}>2 - Poor</option>
                <option value={1}>1 - Bad</option>
              </select>
              <textarea
                name="comment"
                placeholder="Write your feedback"
                value={form.comment}
                onChange={onChange}
                required
              />
              {error && <p className="commerce-error">{error}</p>}
              {notice && <p className="commerce-note">{notice}</p>}
              <button type="submit" className="commerce-btn" disabled={loading}>
                {loading ? 'Submitting...' : 'Submit review'}
              </button>
            </form>
          </section>

          <section className="commerce-card">
            <h3>Recent feedback</h3>
            <div className="reviews-list">
              {reviews.length === 0 && <p>No reviews yet.</p>}
              {reviews.map((review) => (
                <article key={review._id} className="review-item">
                  <div className="review-head">
                    <strong>{review.name}</strong>
                    <span>{'\u2605'.repeat(review.rating)}{'\u2606'.repeat(5 - review.rating)}</span>
                  </div>
                  <p>{review.comment}</p>
                </article>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export default Reviews;
