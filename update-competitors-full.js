import fetch from 'node-fetch';

async function updateCompetitors() {
  const analysisId = 2590; 
  
  // More realistic set of 20 competitors (typical Amazon search results)
  const competitorsData = [
    {
      asin: "B09V7RJXHB",
      title: "Anker USB C Charger, 735 Charger (GaNPrime 65W), 3-Port Fast Compact Foldable Wall Charger",
      price: "$39.99",
      listing_price: "$59.99", 
      rating: "4.6",
      number_of_ratings: "3245",
      image_url: "https://m.media-amazon.com/images/I/61RGTZXJ19L._AC_SX679_.jpg",
      is_prime_eligible: true,
      is_sponsored: false,
      product_rank: 1,
      best_seller_rank: 45
    },
    {
      asin: "B0B3HGM8L9",
      title: "UGREEN 65W USB C Wall Charger, Nexode 3-Port GaN Fast Charger Block",
      price: "$49.99",
      listing_price: "$69.99",
      rating: 4.5,
      number_of_ratings: 2890,
      image_url: "https://m.media-amazon.com/images/I/51cVTX+MJGL._AC_SX679_.jpg",
      is_prime_eligible: true,
      is_sponsored: true,
      product_rank: 2,
      best_seller_rank: 67
    },
    {
      asin: "B0CCXQZLDQ",
      title: "Amazon Basics 65W Three-Port GaN USB-C Wall Charger with 2 USB-C Ports",
      price: "$29.99",
      listing_price: "$39.99",
      rating: "4.3",
      number_of_ratings: "1567",
      image_url: "https://m.media-amazon.com/images/I/41eVG7ktfVL._AC_SX679_.jpg",
      is_prime_eligible: true,
      is_sponsored: false,
      product_rank: 3,
      best_seller_rank: 89
    },
    {
      asin: "B0C1H6L6TK",
      title: "Belkin 65W USB-C PD 3.0 PPS Wall Charger, Fast Charging Power Adapter",
      price: "$44.99",
      listing_price: "$54.99",
      rating: 4.4,
      number_of_ratings: 1823,
      image_url: "https://m.media-amazon.com/images/I/51KQxKQ5Z4L._AC_SX679_.jpg",
      is_prime_eligible: true,
      is_sponsored: false,
      product_rank: 4,
      best_seller_rank: 102
    },
    {
      asin: "B0B2SBV9DY",
      title: "Baseus 65W USB C Charger Block, 3 Port GaN III Fast Wall Charger",
      price: "$35.99",
      listing_price: "$49.99",
      rating: "4.5",
      number_of_ratings: "2145",
      image_url: "https://m.media-amazon.com/images/I/61u6AFKXKnL._AC_SX679_.jpg",
      is_prime_eligible: true,
      is_sponsored: false,
      product_rank: 5,
      best_seller_rank: 123
    },
    {
      asin: "B0C5T74KRV",
      title: "RAVPower 65W 4-Port Desktop Charging Station, GaN Tech Fast Charger",
      price: "$52.99",
      listing_price: "$69.99",
      rating: "4.3",
      number_of_ratings: "987",
      image_url: "https://m.media-amazon.com/images/I/71LUCW3sK2L._AC_SX679_.jpg",
      is_prime_eligible: true,
      is_sponsored: true,
      product_rank: 6,
      best_seller_rank: 156
    },
    {
      asin: "B09W5T386K",
      title: "Spigen 65W USB C Charger, ArcStation Pro GaN Fast Wall Charger",
      price: "$34.99",
      listing_price: "$45.99",
      rating: "4.4",
      number_of_ratings: "1654",
      image_url: "https://m.media-amazon.com/images/I/51W3yge-RVL._AC_SX679_.jpg",
      is_prime_eligible: true,
      is_sponsored: false,
      product_rank: 7,
      best_seller_rank: 178
    },
    {
      asin: "B0BQJ6WF5R",
      title: "AOHI 65W USB C Charger, The Future Creative Magcube GaN+ Fast Charger",
      price: "$42.99",
      listing_price: "$59.99",
      rating: "4.6",
      number_of_ratings: "892",
      image_url: "https://m.media-amazon.com/images/I/51NxB5mi+XL._AC_SX679_.jpg",
      is_prime_eligible: true,
      is_sponsored: false,
      product_rank: 8,
      best_seller_rank: 201
    },
    {
      asin: "B09C5RG6KV",
      title: "Nekteck 65W USB C Wall Charger with Foldable Plug, GaN II Tech",
      price: "$29.99",
      listing_price: "$39.99",
      rating: "4.2",
      number_of_ratings: "2341",
      image_url: "https://m.media-amazon.com/images/I/51q9YFbFC+L._AC_SX679_.jpg",
      is_prime_eligible: true,
      is_sponsored: false,
      product_rank: 9,
      best_seller_rank: 223
    },
    {
      asin: "B0B9S8KV3Q",
      title: "INVZI 65W USB C Charger, GaN 3-Port Fast Wall Charger Block",
      price: "$37.99",
      listing_price: "$49.99",
      rating: "4.5",
      number_of_ratings: "765",
      image_url: "https://m.media-amazon.com/images/I/61BQVIS-8xL._AC_SX679_.jpg",
      is_prime_eligible: true,
      is_sponsored: true,
      product_rank: 10,
      best_seller_rank: 245
    },
    {
      asin: "B0BW4NB8L5",
      title: "INIU 65W USB C Charger, 3-Port PD3.0 QC4.0 Fast Wall Charger",
      price: "$31.99",
      listing_price: "$42.99",
      rating: "4.4",
      number_of_ratings: "1432",
      image_url: "https://m.media-amazon.com/images/I/51HCjFQNmQL._AC_SX679_.jpg",
      is_prime_eligible: true,
      is_sponsored: false,
      product_rank: 11,
      best_seller_rank: 267
    },
    {
      asin: "B09Q5F5GT8",
      title: "Hyphen-X 65W USB C Fast Charger with 4 Ports, Travel Wall Adapter",
      price: "$45.99",
      listing_price: "$59.99",
      rating: "4.3",
      number_of_ratings: "543",
      image_url: "https://m.media-amazon.com/images/I/6126c0v2VJL._AC_SX679_.jpg",
      is_prime_eligible: true,
      is_sponsored: false,
      product_rank: 12,
      best_seller_rank: 289
    },
    {
      asin: "B0C8GZPZ2M",
      title: "MINIX 66W Turbo 3-Port GaN Wall Charger, Fast Charging USB-C Adapter",
      price: "$39.99",
      listing_price: "$54.99",
      rating: "4.5",
      number_of_ratings: "678",
      image_url: "https://m.media-amazon.com/images/I/418JG8z5dJL._AC_SX679_.jpg",
      is_prime_eligible: true,
      is_sponsored: true,
      product_rank: 13,
      best_seller_rank: 312
    },
    {
      asin: "B0B7RHXB8R",
      title: "VOLTME 65W USB C Charger GaN III Tech 3 Port Fast Wall Charger",
      price: "$28.99",
      listing_price: "$39.99",
      rating: "4.2",
      number_of_ratings: "1987",
      image_url: "https://m.media-amazon.com/images/I/51VRW5hQ8LL._AC_SX679_.jpg",
      is_prime_eligible: true,
      is_sponsored: false,
      product_rank: 14,
      best_seller_rank: 334
    },
    {
      asin: "B0BKJGQ5RS",
      title: "JSAUX 65W USB C Charger Block, 3 Port GaN PD Fast Charger Adapter",
      price: "$33.99",
      listing_price: "$45.99",
      rating: "4.4",
      number_of_ratings: "1123",
      image_url: "https://m.media-amazon.com/images/I/61nKgD7L+VL._AC_SX679_.jpg",
      is_prime_eligible: true,
      is_sponsored: false,
      product_rank: 15,
      best_seller_rank: 356
    },
    {
      asin: "B0BQT6F5DG",
      title: "Satechi 65W USB C 4-Port PD GaN Charger – Fast Charging Station",
      price: "$59.99",
      listing_price: "$79.99",
      rating: "4.3",
      number_of_ratings: "432",
      image_url: "https://m.media-amazon.com/images/I/61X0e5cTMLS._AC_SX679_.jpg",
      is_prime_eligible: true,
      is_sponsored: false,
      product_rank: 16,
      best_seller_rank: 378
    },
    {
      asin: "B09V8L8TFW",
      title: "ZMI 65W USB-C Charger 3 Port, PIQ 3.0 Compact Wall Fast Charger",
      price: "$36.99",
      listing_price: "$49.99",
      rating: "4.4",
      number_of_ratings: "876",
      image_url: "https://m.media-amazon.com/images/I/41+xPKRLQqL._AC_SX679_.jpg",
      is_prime_eligible: true,
      is_sponsored: true,
      product_rank: 17,
      best_seller_rank: 401
    },
    {
      asin: "B0BR3T28S5",
      title: "URVNS 65W USB C Wall Charger, 4 Port GaN III Fast Charging Block",
      price: "$41.99",
      listing_price: "$55.99",
      rating: "4.2",
      number_of_ratings: "564",
      image_url: "https://m.media-amazon.com/images/I/517W8JoOBpL._AC_SX679_.jpg",
      is_prime_eligible: true,
      is_sponsored: false,
      product_rank: 18,
      best_seller_rank: 423
    },
    {
      asin: "B0CCJFXBMH",
      title: "LISEN 65W USB C Fast Charger, Foldable 3-Port GaN Wall Charger",
      price: "$30.99",
      listing_price: "$41.99",
      rating: "4.3",
      number_of_ratings: "1245",
      image_url: "https://m.media-amazon.com/images/I/51HhUaM7PmL._AC_SX679_.jpg",
      is_prime_eligible: true,
      is_sponsored: false,
      product_rank: 19,
      best_seller_rank: 445
    },
    {
      asin: "B0BXJF9FLT",
      title: "Nekmit 65W USB C Charger, Slim Flat 4-Port Fast Wall Charger",
      price: "$38.99",
      listing_price: "$52.99",
      rating: "4.5",
      number_of_ratings: "432",
      image_url: "https://m.media-amazon.com/images/I/61vI9uOgOsL._AC_SX679_.jpg",
      is_prime_eligible: true,
      is_sponsored: false,
      product_rank: 20,
      best_seller_rank: 467
    }
  ];

  try {
    const response = await fetch(`http://localhost:5000/api/admin/analyses/${analysisId}/competitors`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': 'connect.sid=s%3ADdYuuCslHu1ACAbvSYHMLYmPWsTSWU8j.hhd9Z5i%2Bcw1Vybe%2FoCqHwC6EE3sOkzMki1l5BaIL9%2F0'
      },
      body: JSON.stringify({ competitors: competitorsData })
    });

    const result = await response.json();
    console.log('✅ Updated with 20 competitors:', result);
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

updateCompetitors();