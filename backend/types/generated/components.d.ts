import type { Schema, Struct } from '@strapi/strapi';

export interface ElementsFilterButton extends Struct.ComponentSchema {
  collectionName: 'components_elements_filter_buttons';
  info: {
    displayName: 'FilterButton';
  };
  attributes: {
    key: Schema.Attribute.String;
    label: Schema.Attribute.String;
  };
}

export interface ElementsLinks extends Struct.ComponentSchema {
  collectionName: 'components_elements_links';
  info: {
    displayName: 'Links';
  };
  attributes: {
    label: Schema.Attribute.String;
    url: Schema.Attribute.String;
  };
}

export interface ElementsStatCard extends Struct.ComponentSchema {
  collectionName: 'components_elements_stat_cards';
  info: {
    displayName: 'StatCard';
  };
  attributes: {
    icon: Schema.Attribute.String;
    label: Schema.Attribute.String;
    trend: Schema.Attribute.String;
    value: Schema.Attribute.String;
  };
}

declare module '@strapi/strapi' {
  export module Public {
    export interface ComponentSchemas {
      'elements.filter-button': ElementsFilterButton;
      'elements.links': ElementsLinks;
      'elements.stat-card': ElementsStatCard;
    }
  }
}
