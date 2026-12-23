export type User = {
  id: number;
  username: string;
  ime: string;
  prezime: string;
  slika_url?: string | null;
};

export type Listing = {
  id: number;
  naslov: string;
  cena: number | string;
  valuta?: string;
  kategorija?: string;
  mesto?: string;
  slika_url?: string | null;
  kreiran_u?: string;
};

export type Category = {
  id: string;
  title: string;
  icon: string;
  image: string;
};

export const CATEGORIES: Category[] = [
  { id: "racunari", title: "Рачунари", icon: "laptop", image: "https://cdn-icons-png.flaticon.com/512/4703/4703650.png" },
  { id: "telefoni", title: "Телефони", icon: "phone-portrait", image: "https://cdn-icons-png.flaticon.com/512/4477/4477610.png" },
  { id: "kuca", title: "Кућа и двориште", icon: "home", image: "https://cdn-icons-png.flaticon.com/512/6831/6831963.png" },
  { id: "odeca", title: "Одећа и обућа", icon: "shirt", image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS_yj44ea1oyyXqfoG7zfdFjz2y7mfoF02sxXoVXONGCA&s=10" },
  { id: "sport", title: "Спорт и бицикли", icon: "bicycle", image: "https://cdn-icons-png.flaticon.com/512/5351/5351478.png" },
  { id: "ostalo", title: "Остало", icon: "grid", image: "https://w7.pngwing.com/pngs/267/532/png-transparent-computer-icons-icon-design-others-miscellaneous-blue-text.png" }
];