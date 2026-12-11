import Cal, { getCalApi } from "@calcom/embed-react";
import { useNavigate } from "react-router-dom";
import { useEffect, useRef } from "react";

export default function CalEmbed({ link, onBookingSuccess }) {
  const navigate = useNavigate();
  const onBookingSuccessRef = useRef(onBookingSuccess);
  onBookingSuccessRef.current = onBookingSuccess;

  useEffect(() => {
    let active = true;

    (async function () {
      const cal = await getCalApi({ namespace: "ig" });
      if (!active) return;

      cal("ui", {
        cssVarsPerTheme: {
          light: { "cal-brand": "#ff6f3c" },
          dark: { "cal-brand": "#ff6f3c" },
        },
        hideEventTypeDetails: true,
        layout: "month_view",
      });

      cal("on", {
        action: "bookingSuccessfulV2",
        callback: (e) => {
          if (!active) return;
          const { data } = e.detail || {};

          onBookingSuccessRef.current?.(data);

          navigate("/thank-you", {
            state: { booking: data?.booking, attendee: data?.attendee },
          });
        },
      });
    })();

    return () => {
      active = false;
    };
  }, [navigate]);

  return (
    <Cal
      namespace="ig"
      calLink={link}
      style={{ width: "100%", height: "100%", overflow: "scroll" }}
      config={{ layout: "month_view", useSlotsViewOnSmallScreen: "true" }}
    />
  );
}
