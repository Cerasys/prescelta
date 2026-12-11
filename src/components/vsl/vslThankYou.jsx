import React, { useState } from "react";
import { useLocation } from "react-router-dom";
import "./vslThankYou.css";

const THANK_YOU_VIDEO_URL = ""; // Add your video URL once recorded, e.g. "/video/thank-you.mp4"
const SOCIAL_CARD_IMAGE_URL =
  "https://img.youtube.com/vi/nO9p-7UNK3k/hqdefault.jpg";

const FAQ_ITEMS = [
  {
    question: "How should I prepare for our call?",
    answer:
      "Have your key numbers handy (these do not need to be exact). Things like current monthly revenue, AOV, acquisition channels. And where you feel the biggest bottleneck is right now.",
  },
  {
    question: "What happens during the call?",
    answer:
      "In advance, Nathan and his team will look at your brand to identify weak spots and potential improvements which we'll present these findings to you in the call.",
  },
  {
    question: "Do I need to send anything ahead of time?",
    answer:
      "Nope, you're good. If you gave us the right brand handle we'll look at everything involved.",
  },
  {
    question: "What if I need to reschedule?",
    answer:
      "Use the reschedule link in your confirmation email as early as possible.",
  },
];

function formatBookingTime(booking) {
  const rawStart = booking?.startTime || booking?.start || "";
  if (!rawStart) return "";
  const parsed = new Date(rawStart);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleString([], {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });
}

export default function ThankYouPage() {
  const location = useLocation();
  const [openIndex, setOpenIndex] = useState(0);

  const state = location.state || {};
  const attendeeName =
    state.attendee?.name || state.booking?.attendees?.[0]?.name || "";
  const bookingTimeLabel = formatBookingTime(state.booking);

  const toggleFaq = (idx) => {
    setOpenIndex((prev) => (prev === idx ? -1 : idx));
  };

  return (
    <main className="ty-page">
      <header className="ty-header">
        <p className="ty-eyebrow">Call Confirmed</p>
        <h1 className="ty-headline">
          <span className="hro-gradient-text">
            {attendeeName
              ? `You're Booked In, ${attendeeName}`
              : "You're Booked In"}
          </span>
        </h1>
        <p className="ty-subheadline">
          Check your inbox for the calendar invite and call details.
          {bookingTimeLabel ? ` Scheduled for ${bookingTimeLabel}.` : ""}
        </p>
      </header>

      {THANK_YOU_VIDEO_URL && (
        <section className="ty-video-section" aria-label="Thank You Video">
          <div className="ty-video-card">
            <div className="ty-video-wrapper-inner">
              <video
                className="ty-video-player"
                src={THANK_YOU_VIDEO_URL}
                controls
                playsInline
                preload="metadata"
              >
                Your browser does not support the video tag.
              </video>
            </div>
          </div>
        </section>
      )}

      <div className="ty-split-row">
        <section className="ty-glass-card" aria-label="Social Channels">
          <h1 className="ty-card-title">Grow Your Brand</h1>
          <br />
          {SOCIAL_CARD_IMAGE_URL && (
            <div className="ty-social-media-wrap">
              <img
                src={SOCIAL_CARD_IMAGE_URL}
                alt="YouTube video preview"
                className="ty-social-media"
              />
            </div>
          )}

          <p className="ty-card-description">
            Watch brand breakdowns, case studies, and education.
          </p>
          <div className="ty-social-actions">
            <a
              className="ty-social-btn ty-social-btn--ig"
              href="https://www.instagram.com/nathanbelee/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Instagram
            </a>
            <a
              className="ty-social-btn ty-social-btn--yt"
              href="https://www.youtube.com/@nathanbelee/videos"
              target="_blank"
              rel="noopener noreferrer"
            >
              YouTube
            </a>
          </div>
        </section>

        <section
          className="ty-glass-card"
          aria-label="Frequently Asked Questions"
        >
          <h1 className="ty-card-title">Quick FAQ</h1>
          <p className="ty-card-description">What should you expect?</p>

          <div className="ty-faq-list">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div key={item.question} className="ty-faq-item">
                  <button
                    type="button"
                    className="ty-faq-trigger"
                    aria-expanded={isOpen}
                    onClick={() => toggleFaq(idx)}
                  >
                    <span>{item.question}</span>
                    <span className="ty-faq-toggle" aria-hidden="true">
                      {isOpen ? "−" : "+"}
                    </span>
                  </button>
                  {isOpen && <p className="ty-faq-answer">{item.answer}</p>}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}
