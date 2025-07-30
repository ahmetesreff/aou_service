export interface EnhancedPage {
  id: number;
  slug: string;
  slugTR: string;
  slugEN?: string;
  title: string;
  data: {
    type: string;
    content: string;
    metaTags: Record<string, any>;
    category?: string;
    seoImageId?: number | null;
    pageImageId?: number | null;
    hierarchy?: {
      childs?: {};
      parents?: {};
      pagination?:{};
    };
    dates?: {};
    seoImage?: { url: string; alt: string } | null;
    pageImage?: { url: string; alt: string } | null;
    slider?: number[];
    sliderDetails?: { id: number; url: string; alt: string }[];
    translations?: {
      [lang: string]: {
        title: string;
        title2?: string;
        content: string;
        metaTags: { title: string; description: string; keywords?: string };
      };
    };
    customData?: {
      url?: string;
      title2?: string;
      logos?: {};
      'ld+json'?: {
        '@context'?: string;
        '@type'?: string;
        name?: string;
        image?: string;
        telephone?: string;
        email?: string;
        address?: {
          '@type'?: string;
          streetAddress?: string;
          addressLocality?: string;
          addressRegion?: string;
          addressCountry?: string;
          postalCode?: string;
        };
        openingHoursSpecification?: {
          '@type'?: string;
          dayOfWeek?: {
            '@type'?: string;
            name?: string;
          };
        };
        url?: string;
      };
      extraImage?: number | { url: string; alt: string } | null;
      contact?: {
        title?: string;
        phone?: string;
        desc?: string;
        mail?: string;
        address?: string;
        location?: string;
        mapUrl?: string;
      };
      social?: {
        facebook?: string;
        twitter?: string;
        instagram?: string;
      };
      store?: {
        apple?: string;
        android?: string;
      };
      labels?: {
        copyright?: string;
        more?: string;
        tr?: {
          label1?: string;
          label2?: string;
          label3?: string;
          label4?: string;
          label5?: string;
        },
        en?: {
          label1?: string;
          label2?: string;
          label3?: string;
          label4?: string;
          label5?: string;
        }
      };
      pages?: {
        hakkimizda?: {
          name?: string;
          name2?: string;
          url?: string;
          img?: string;
          img2?: string;
          contentSmall?: string;
        };
        sektorler?: {
          name?: string;
          name2?: string;
          url?: string;
          img?: string;
          img2?: string;
          contentSmall?: string;
        };
        medya?: {
          name?: string;
          name2?: string;
          url?: string;
          img?: string;
          img2?: string;
          contentSmall?: string;
        };
        iletisim?: {
          name?: string;
          name2?: string;
          url?: string;
          img?: string;
          img2?: string;
          contentSmall?: string;
        };
        sozlesmeler?: {
          name?: string;
          name2?: string;
          url?: string;
          img?: string;
          img2?: string;
          contentSmall?: string;
          openMenu?: number;
        };
        'foot-info'?: {
          name?: string;
          url?: string;
          img?: string;
          content?: string;
        };
      };
      childs?: {
        hakkimizda?: {
          kurucumuz?: {
            name?: string;
            url?: string;
            img?: string;
            contentSmall?: string;
          };
          tarihcemiz?: {
            name?: string;
            url?: string;
            img?: string;
            contentSmall?: string;
          };
          'yonetim-kurulu'?: {
            name?: string;
            url?: string;
            img?: string;
            contentSmall?: string;
          };
          'baskanin-mesaji'?: {
            name?: string;
            url?: string;
            img?: string;
            contentSmall?: string;
          };
        };
        sektorler?: {
          ulasim?: {
            name?: string;
            url?: string;
            img?: string;
            img2?: string;
            contentSmall?: string;
          };
          otomotiv?: {
            name?: string;
            url?: string;
            img?: string;
            img2?: string;
            contentSmall?: string;
          };
          lojistik?: {
            name?: string;
            url?: string;
            img?: string;
            img2?: string;
            contentSmall?: string;
          };
        };
        medya?: {
          haberler?: {
            name?: string;
            url?: string;
            img?: string;
            contentSmall?: string;
          };
          'kurumsal-kimlik-kilavuzlari'?: {
            name?: string;
            url?: string;
            img?: string;
            contentSmall?: string;
          };
        };
        iletisim?: {
          'bize-ulasin'?: {
            name?: string;
            url?: string;
            img?: string;
            contentSmall?: string;
          };
          'ulasim-iletisim'?: {
            name?: string;
            url?: string;
            img?: string;
            contentSmall?: string;
          };
          'lojistik-iletisim'?: {
            name?: string;
            url?: string;
            img?: string;
            contentSmall?: string;
          };
        };
        sozlesmeler?: {
          'aydinlatma-metni'?: {
            name?: string;
            url?: string;
            img?: string;
            contentSmall?: string;
          };
          'cerez-politikasi'?: {
            name?: string;
            url?: string;
            img?: string;
            contentSmall?: string;
          };
          kvkk?: {
            name?: string;
            url?: string;
            img?: string;
            contentSmall?: string;
          };
        };
      };
      cookie?: {
        tr?: {
          txt?: string;
          btn?: string;
        },
        en?: {
          txt?: string;
          btn?: string;
        }
      };
      formCheck?: {
        tr?: {},
        en?:{},
      },
      translations?: {
        [lang: string]: {
          title2?: string;
          pages?: {},
          childs?: {},
          about?: {
            title?: string;
            description?: string;
            sektor?: { name?: string; [key: string]: unknown };
            person?: { name?: string; [key: string]: unknown };
            award?: { name?: string; [key: string]: unknown };
          };
          contact?: {
            title?: string;
            desc?: string;
            [key: string]: unknown;
          }
          news?: Array<{
            name?: string;
            content?: string;
            [key: string]: unknown;
          }>;
          groups?: {
            name?: string;
            content?: string;
            [key: string]: unknown;
          };
          faaliyet?: {
            title?: string;
            description?: string;
            alanlar?: Array<{
              title?: string;
              [key: string]: unknown;
            }>;
          };
        };
      };
      about?: {
        title?: string;
        description?: string;
        sektor?: { name?: string; num?: string; img?: string; [key: string]: unknown };
        person?: { name?: string; num?: string; img?: string; [key: string]: unknown };
        award?: { name?: string; num?: string; img?: string; [key: string]: unknown };
      };
      news?: Array<{
        name?: string;
        content?: string;
        img?: string;
        url?: string;
        [key: string]: unknown;
      }>;
      groups?: {
        name?: string;
        content?: string;
        [key: string]: unknown;
      };
      faaliyet?: {
        title?: string;
        description?: string;
        alanlar?: Array<{
          title?: string;
          url?: string;
          img?: string;
          [key: string]: unknown;
        }>;
      };
      [key: string]: unknown;
    };
  };
  sections: { contentId?: number; order: number }[];
  siteId: number;
  parentId: number | null;
}