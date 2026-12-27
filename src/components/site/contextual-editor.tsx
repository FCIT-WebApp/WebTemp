"use client";

/* CMS editor of the contextual side panel — loaded only when an authorised
 * viewer opens it (keeps the CMS out of the visitors' bundle). */

import { CrudManager, type EntityDef } from "@/components/platform/crud-manager";
import {
  siteDepartmentsEntity, siteStaffEntity, siteLabsEntity, siteResearchEntity, sitePublicationsEntity, sitePartnershipsEntity,
  sitePartnershipCategoriesEntity, siteDocumentsEntity, siteActivitiesEntity, siteNewsEntity, siteEventsEntity, siteSocialEntity,
  sitePagesEntity, siteUnitsEntity, programsSiteEntity, contactMessagesEntity,
} from "@/components/platform/site-entities";
import { programsEntity, announcementsEntity } from "@/components/platform/entity-schemas";
import { heroSlidesEntity } from "@/components/portals/cms-hub";

export const ENTITIES: Record<string, EntityDef> = {
  departments: siteDepartmentsEntity, staff_members: siteStaffEntity, labs: siteLabsEntity, research_projects: siteResearchEntity,
  publications: sitePublicationsEntity, partnerships: sitePartnershipsEntity, partnership_categories: sitePartnershipCategoriesEntity,
  academic_documents: siteDocumentsEntity, student_activities: siteActivitiesEntity, news: siteNewsEntity, events: siteEventsEntity,
  social_links: siteSocialEntity, pages: sitePagesEntity, programs: programsSiteEntity(programsEntity), hero_slides: heroSlidesEntity,
  announcements: announcementsEntity, contact_messages: contactMessagesEntity, units: siteUnitsEntity,
};


export default function ContextualEditor({ collection, scope, autoOpen }: {
  collection: string; scope?: (x: any) => boolean; autoOpen?: { id?: string; create?: boolean; defaults?: Record<string, any> };
}) {
  const entity = ENTITIES[collection];
  if (!entity) return null;
  return <CrudManager entity={entity} scope={scope} autoOpen={autoOpen} />;
}
