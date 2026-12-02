export const properties = [
  {
    address: '62 Lyme Road, Hanover, NH',
    town: 'Hanover',
    stateStreetAddress: '62 LYME RD',
    listingPaths: ['lmcre.com/listings/62-lyme-road-hanover-nh-for-sale'],
    municipality: {
      assessingUrl: 'https://www.hanovernh.org/165/Assessing-Department',
      taxUrl: 'https://www.hanovernh.org/157/Tax-Collector',
    },
    records: [
      {
        kind: 'listing_snapshot',
        url: 'https://lmcre.com/listings/62-lyme-road-hanover-nh-for-sale/',
        observedOn: '2026-12-02',
        fields: { askingPriceUsd: 1200000, advertisedUse: 'Restaurant space and apartment' },
      },
      {
        kind: 'town_hearing',
        url: 'https://www.hanovernh.org/Calendar.aspx?EID=3387',
        date: '2026-05-28',
        fields: {
          mapLot: '46 / 6',
          zoningDistrict: 'RO',
          caseNumber: '4606-Z2026-05',
          request: 'Special exception for retail sales',
        },
      },
      {
        kind: 'town_hearing',
        url: 'https://www.hanovernh.org/Calendar.aspx?EID=3439',
        date: '2026-06-25',
        fields: {
          mapLot: '46 / 6',
          zoningDistrict: 'RO',
          caseNumber: '4606-Z2026-08',
          request: 'Variance for an art school and residence',
        },
      },
    ],
    openQuestions: [
      'Confirm current availability and price with the broker.',
      'The town hearings identify Map 46, Lot 6. Confirm how that identifier relates to the state parcel record.',
      'Check the hearing decisions and ask the town whether the restaurant can reopen.',
      'Request the latest tax bill, leases, and operating statements.',
    ],
  },
  {
    address: '99 Union Square, Milford, NH',
    town: 'Milford',
    stateStreetAddress: '99 UNION SQ',
    listingPaths: [
      'crexi.com/properties/1923722/new-hampshire-99-union-square',
      'loopnet.com/listing/99-union-sq-milford-nh/35788349',
    ],
    municipality: {
      assessingUrl: 'https://www.milford.nh.gov/gismapping',
      taxUrl: 'https://milfordnh.munisselfservice.com/citizens/RealEstate/Default.aspx?mode=new',
    },
    records: [
      {
        kind: 'listing_snapshot',
        url: 'https://www.crexi.com/properties/1923722/new-hampshire-99-union-square',
        date: '2025-12-01',
        fields: {
          askingPriceUsd: 600000,
          advertisedCapRatePercent: 6.26,
          buildingSquareFeet: 3226,
          parcelReference: '25/26',
        },
      },
      {
        kind: 'listing_snapshot',
        url: 'https://www.loopnet.com/Listing/99-Union-Sq-Milford-NH/35788349/',
        observedOn: '2026-12-02',
        fields: {
          buildingSquareFeet: 2593,
          parcelReference: 'MFRD-000025-000000-000026',
          advertisingStatus: 'No longer advertised on LoopNet',
        },
      },
    ],
    openQuestions: [
      'Confirm current availability and price with the broker.',
      'Check why the two listings report different building areas.',
      'Request the latest tax bill, rent roll, and actual operating expenses.',
    ],
  },
];
