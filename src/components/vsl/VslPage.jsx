import React, { useEffect, useRef, useState } from "react";
import CalEmbed from "./calEmbed";
import "./vslPage.css";

const SHEETS_WEBHOOK_URL =
  "https://script.google.com/a/macros/hoshinomedia.com/s/AKfycbxSK7d73KntONM4axu7LGdDZwegiHcDaCXYVDLvVX-QTL50kTUYRt-WTTZ-LOCNikXBVg/exec";

function getWatchBucket(pct) {
  if (pct >= 75) return "75-100%";
  if (pct >= 50) return "50-74%";
  if (pct >= 25) return "25-49%";
  if (pct > 0) return "1-24%";
  return "0% (Did not play)";
}

function createSessionId() {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `sess_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function sendToSheets(eventName, dataPayload) {
  if (!SHEETS_WEBHOOK_URL) return;

  const body = JSON.stringify({
    event_name: eventName,
    data: {
      ...dataPayload,
      page_url: window.location.href,
    },
  });

  try {
    if (typeof fetch === "function") {
      fetch(SHEETS_WEBHOOK_URL, {
        method: "POST",
        mode: "no-cors",
        keepalive: true,
        body,
      }).catch((err) => console.error("Sheets webhook error:", err));
      return;
    }
  } catch (err) {
    console.error("Sheets fetch threw:", err);
  }

  try {
    if (
      typeof navigator !== "undefined" &&
      typeof navigator.sendBeacon === "function"
    ) {
      const blob = new Blob([body], { type: "text/plain;charset=UTF-8" });
      navigator.sendBeacon(SHEETS_WEBHOOK_URL, blob);
    }
  } catch (_) {
    // Ignore beacon errors
  }
}

export default function VslPage() {
  const videoRef = useRef(null);
  const sessionIdRef = useRef(createSessionId());
  const maxPercentWatchedRef = useRef(0);
  const clickedPlayRef = useRef(false);
  const hasBookIntentRef = useRef(false);
  const hasBookedRef = useRef(false);
  const nonBookingLoggedRef = useRef(false);
  const milestonesFiredRef = useRef(new Set());

  const [hasStarted, setHasStarted] = useState(false);

  const VIDEO_MP4_URL =
    "https://media.hoshinomedia.com/VSL%20SHORT%20captions.mp4";
  const MILESTONES = Array.from({ length: 20 }, (_, i) => (i + 1) * 5);

  const trackEvent = (eventName, payload = {}, options = {}) => {
    const fullPayload = {
      session_id: sessionIdRef.current,
      clicked_play: clickedPlayRef.current,
      ...payload,
    };

    console.log("[VSL Analytics]", eventName, fullPayload);

    // 1. Strip PII (email) before forwarding to GA4
    const { attendee_email, ...gaPayload } = fullPayload;

    if (typeof window.gtag === "function") {
      window.gtag("event", eventName, gaPayload);
    }

    // 2. Send booking events and explicit non-booking exits to Google Sheets
    if (options.sendToSheets) {
      sendToSheets(eventName, fullPayload);
    }
  };

  const handlePlay = () => {
    setHasStarted(true);
    clickedPlayRef.current = true;

    if (!milestonesFiredRef.current.has("play")) {
      milestonesFiredRef.current.add("play");
      trackEvent("vsl_play", { video_src: VIDEO_MP4_URL });
    }
  };

  const handleOverlayPlay = () => {
    if (videoRef.current) {
      videoRef.current.play();
    }
  };

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video || !video.duration) return;

    const currentPercent = Math.min(
      100,
      Math.round((video.currentTime / video.duration) * 100),
    );

    if (currentPercent > maxPercentWatchedRef.current) {
      maxPercentWatchedRef.current = currentPercent;
    }

    MILESTONES.forEach((milestone) => {
      if (
        currentPercent >= milestone &&
        !milestonesFiredRef.current.has(milestone)
      ) {
        milestonesFiredRef.current.add(milestone);
        trackEvent("vsl_milestone", {
          milestone_percent: milestone,
          seconds_watched: Math.round(video.currentTime),
        });
      }
    });
  };

  const handleEnded = () => {
    maxPercentWatchedRef.current = 100;
  };

  const handleBookIntent = (source = "calendar_slot_selected") => {
    hasBookIntentRef.current = true;

    if (milestonesFiredRef.current.has("book_intent")) return;
    milestonesFiredRef.current.add("book_intent");

    trackEvent(
      "vsl_book_intent",
      {
        intent_source: source,
        max_percent_watched: maxPercentWatchedRef.current,
        watched_bucket: getWatchBucket(maxPercentWatchedRef.current),
      },
      { sendToSheets: true },
    );
  };

  const handleBookingSuccess = (bookingData) => {
    hasBookedRef.current = true;
    const pct = maxPercentWatchedRef.current;

    trackEvent(
      "vsl_call_booked",
      {
        max_percent_watched: pct,
        watched_bucket: getWatchBucket(pct),
        attendee_email:
          bookingData?.attendee?.email ||
          bookingData?.booking?.attendees?.[0]?.email ||
          bookingData?.responses?.email?.value ||
          "",
      },
      { sendToSheets: true },
    );
  };

  // Track viewers who exit without booking (whether they played, showed intent, or did neither)
  useEffect(() => {
    const recordNonBookingIfApplicable = () => {
      if (hasBookedRef.current || nonBookingLoggedRef.current) return;

      nonBookingLoggedRef.current = true;
      const pct = maxPercentWatchedRef.current;

      let bookingStatus = "bounced_or_no_action";
      if (hasBookIntentRef.current) {
        bookingStatus = "abandoned_after_intent";
      } else if (clickedPlayRef.current) {
        bookingStatus = "watched_no_intent";
      }

      trackEvent(
        "vsl_no_booking",
        {
          max_percent_watched: pct,
          watched_bucket: getWatchBucket(pct),
          booking_status: bookingStatus,
        },
        { sendToSheets: true },
      );
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        recordNonBookingIfApplicable();
      } else if (document.visibilityState === "visible") {
        // Re-arm if they return and later leave again without booking
        if (!hasBookedRef.current) {
          nonBookingLoggedRef.current = false;
        }
      }
    };

    const handleExit = () => {
      recordNonBookingIfApplicable();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handleExit);
    window.addEventListener("beforeunload", handleExit);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handleExit);
      window.removeEventListener("beforeunload", handleExit);
    };
  }, []);

  return (
    <main className="vsl-page">
      <header className="vsl-header">
        <h1 className="vsl-headline">
          Turning marketing channels into a
          <span className="hro-gradient-text"> Compounding Loop</span>
        </h1>
        <p className="vsl-subheadline">
          Connecting ads, cohorts, and retention using 3 pillars
        </p>
      </header>

      <section className="vsl-video-section" aria-label="Video Sales Letter">
        <div className="vsl-video-wrapper">
          <video
            ref={videoRef}
            className="vsl-video-player"
            src={VIDEO_MP4_URL}
            controls
            playsInline
            preload="metadata"
            onPlay={handlePlay}
            onTimeUpdate={handleTimeUpdate}
            onEnded={handleEnded}
          >
            Your browser does not support the video tag.
          </video>

          {!hasStarted && (
            <button
              type="button"
              className="vsl-play-overlay"
              onClick={handleOverlayPlay}
            >
              Click to Watch (4:25)
            </button>
          )}
        </div>
      </section>

      <section className="vsl-cta-section" aria-label="Book a Strategy Call">
        <div className="vsl-cta-header">
          <h1 className="vsl-cta-title">
            Want to learn how to implement this?
          </h1>
          <p className="vsl-cta-description">
            Grab a time below to lock in your audit.
          </p>
        </div>

        <div className="vsl-calendar-embed">
          <CalEmbed
            link="nathanbelee/ig"
            onSlotSelected={() => handleBookIntent("calendar_slot_selected")}
            onBookingSuccess={handleBookingSuccess}
          />
        </div>
      </section>
    </main>
  );
}
