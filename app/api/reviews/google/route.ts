import { NextResponse } from "next/server";

export async function GET() {
  try {
    const apiKey = process.env.GOOGLE_PLACES_API_KEY;
    const placeId = process.env.GOOGLE_PLACE_ID;

    if (!apiKey || !placeId) {
      return NextResponse.json(
        { 
          success: false, 
          error: "Google Places API credentials not configured",
          data: []
        },
        { status: 200 }
      );
    }

    const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=name,rating,reviews,user_ratings_total&key=${apiKey}`;
    
    const response = await fetch(url);
    const data = await response.json();

    if (data.status !== "OK") {
      return NextResponse.json(
        { 
          success: false, 
          error: data.error_message || "Failed to fetch Google reviews",
          data: []
        },
        { status: 200 }
      );
    }

    const reviews = data.result.reviews || [];
    const formattedReviews = reviews.map((review: any) => ({
      id: review.time,
      author_name: review.author_name,
      author_photo: review.profile_photo_url,
      rating: review.rating,
      text: review.text,
      time: review.time,
      relative_time: review.relative_time_description,
    }));

    return NextResponse.json({
      success: true,
      data: formattedReviews,
      summary: {
        rating: data.result.rating,
        total_ratings: data.result.user_ratings_total,
      }
    });
  } catch (error) {
    console.error("Error fetching Google reviews:", error);
    return NextResponse.json(
      { 
        success: false, 
        error: "Internal server error",
        data: []
      },
      { status: 200 }
    );
  }
}
