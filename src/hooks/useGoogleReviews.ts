import { useCallback, useEffect, useState } from "react";
import fallbackReviews from "../data/reviews.json";

export type GoogleReview = {
  id: string;
  authorName: string;
  authorUrl: string | null;
  profilePhotoUrl: string | null;
  rating: number;
  text: string;
  publishTime: string | null;
  relativePublishTime: string | null;
};

export type GoogleReviewsResponse = {
  placeId: string;
  placeName: string;
  rating: number | null;
  userRatingCount: number | null;
  googleMapsUrl: string | null;
  reviews: GoogleReview[];
  fetchedAt: string;
  expiresAt: string;
  stale: boolean;
  warning?: string;
};

type UseGoogleReviewsState = {
  data: GoogleReviewsResponse;
  isLoading: boolean;
  retry: () => void;
};

const FALLBACK_REVIEWS: GoogleReviewsResponse = {
  placeId: "",
  placeName: "The Alpine Ops",
  rating: 5,
  userRatingCount: null,
  googleMapsUrl: null,
  reviews: fallbackReviews.map((review, index) => ({
    id: `saved-review-${index}`,
    authorName: review.name,
    authorUrl: null,
    profilePhotoUrl: null,
    rating: review.rating,
    text: review.review,
    publishTime: null,
    relativePublishTime: null,
  })),
  fetchedAt: "",
  expiresAt: "",
  stale: true,
  warning: "Showing saved reviews. Live reviews load when you scroll near this section.",
};

const DEFAULT_REVIEWS_ENDPOINT = "https://reviews.thealpineops.com/reviews";

const getReviewsEndpoint = () =>
  import.meta.env.VITE_GOOGLE_REVIEWS_ENDPOINT || DEFAULT_REVIEWS_ENDPOINT;

export const useGoogleReviews = (enabled: boolean): UseGoogleReviewsState => {
  const [data, setData] = useState(FALLBACK_REVIEWS);
  const [isLoading, setIsLoading] = useState(false);
  const [requestVersion, setRequestVersion] = useState(0);

  const retry = useCallback(() => {
    setRequestVersion((version) => version + 1);
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const controller = new AbortController();

    const loadReviews = async () => {
      setIsLoading(true);

      try {
        const response = await fetch(getReviewsEndpoint(), {
          signal: controller.signal,
          headers: {
            Accept: "application/json"
          }
        });

        if (!response.ok) {
          throw new Error(`Reviews request failed with ${response.status}`);
        }

        const payload = (await response.json()) as GoogleReviewsResponse;
        setData(payload);
      } catch {
        if (controller.signal.aborted) return;

        setData((current) => ({
          ...current,
          stale: true,
          warning: "Live Google reviews are unavailable. Showing saved reviews.",
        }));
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    loadReviews();

    return () => controller.abort();
  }, [enabled, requestVersion]);

  return {
    data,
    isLoading,
    retry
  };
};
