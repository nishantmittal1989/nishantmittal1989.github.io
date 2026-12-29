// Articles published on other sites. They sit on the home page timeline beside the posts in
// src/content/blog, and open on the site that published them. Copy an entry to add another.
// `tags` are the topics people can filter by; `keywords` are extra words the search should find.
export const ARTICLES = [
  {
    title: 'Tinder API Style Guide, part 2',
    description: 'How Tinder made Protobuf the single source of truth for its data models across REST, gRPC and events, with the tooling to keep schema changes safe.',
    pubDate: new Date('2026-04-15'),
    minutes: 10,
    tags: ['API Design', 'Schemas'],
    keywords: 'protobuf grpc rest events',
    topics: ['Why scattered schemas caused trouble', 'What was tried first', 'Versioning, naming and enums', 'Errors and shared types', 'Automated checks', 'Impact, and what comes next'],
    where: 'Life at Tinder',
    href: 'https://www.lifeattinder.com/blog/tinder-api-style-guide-part-2',
  },
  {
    title: 'Tinder API Style Guide, part 1',
    description: 'The shared standards that keep REST APIs consistent across many teams at Tinder, from how a URI is named to when an API needs a new version.',
    pubDate: new Date('2024-09-06'), // first published on Medium; the Life at Tinder copy came later
    minutes: 12,
    tags: ['API Design'],
    keywords: 'rest http standards versioning',
    topics: ['Where inconsistent APIs hurt', 'Designing URIs', 'When to publish a new version', 'Path and query parameters', 'Choosing the HTTP method', 'Request headers and tracing'],
    where: 'Life at Tinder',
    href: 'https://www.lifeattinder.com/blog/tinder-api-style-guide-part-1',
  },
  {
    title: 'How we built the Tinder API Gateway',
    description: 'Why Tinder built its own API gateway, and how it lets teams expose and secure their APIs by writing configuration instead of code.',
    pubDate: new Date('2022-10-24'),
    minutes: 9,
    tags: ['API Gateway'],
    keywords: 'microservices spring security kubernetes envoy',
    topics: ['Life before a shared gateway', 'Why existing gateways did not fit', 'Routes as configuration', 'Built-in, custom and global filters', 'How a request is processed'],
    where: 'Medium',
    href: 'https://medium.com/tinder/how-we-built-the-tinder-api-gateway-831c6ca5ceca',
  },
];
