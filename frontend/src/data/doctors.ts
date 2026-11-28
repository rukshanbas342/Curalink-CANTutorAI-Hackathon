// Fictional demo providers. Portraits are illustrative stock photos.
export const doctors = [
  {
    name: "Dr. Sarah Chen",
    specialty: "Family medicine",
    initials: "SC",
    image:
      "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=400&h=480&fit=crop&crop=faces",
    language: "English · Mandarin",
  },
  {
    name: "Dr. James Wilson",
    specialty: "Cardiology",
    initials: "JW",
    image:
      "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=400&h=480&fit=crop&crop=faces",
    language: "English · French",
  },
  {
    name: "Dr. Priya Sharma",
    specialty: "Internal medicine",
    initials: "PS",
    image:
      "https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=400&h=480&fit=crop&crop=faces",
    language: "English · Hindi",
  },
  {
    name: "Dr. Michael Lee",
    specialty: "Family medicine",
    initials: "ML",
    image:
      "https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=400&h=480&fit=crop&crop=faces",
    language: "English · French",
  },
  {
    // Fictional. No portrait: the card shows the illustrated placeholder.
    name: "Dr. Kavitha Raman",
    specialty: "Internal medicine",
    initials: "KR",
    image: "",
    language: "English · Tamil",
  },
];

export type Doctor = (typeof doctors)[number];
