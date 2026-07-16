import { useEffect, useState } from "react";

import UserProfileCard from "../components/UserProfileCard";

import { getProfiles } from "../api";


const DEFAULT_FILTERS = {

    user_id: "",

    merchant: "",

    min_risk: "",

    max_risk: "",

    min_transactions: "",

    fraud_only: false,

    sort_by: "transaction_count",

};


function ProfilesPage() {

    const pageSize = 20;


    const [profiles, setProfiles] =
        useState([]);


    const [page, setPage] =
        useState(0);


    const [loading, setLoading] =
        useState(false);


    const [error, setError] =
        useState("");


    const [filters, setFilters] =
        useState(DEFAULT_FILTERS);


    const updateFilter = (
        key,
        value
    ) => {

        setPage(0);

        setFilters((previous) => ({

            ...previous,

            [key]: value,

        }));

    };


    const clearFilters = () => {

        setPage(0);

        setFilters({
            ...DEFAULT_FILTERS
        });

    };


    useEffect(() => {

        let active = true;


        async function loadProfiles() {

            try {

                setLoading(true);

                setError("");


                const data =
                    await getProfiles(

                        pageSize,

                        page * pageSize,

                        {

                            user_id:
                                filters.user_id ||
                                undefined,

                            merchant:
                                filters.merchant ||
                                undefined,

                            min_risk:
                                filters.min_risk ||
                                undefined,

                            max_risk:
                                filters.max_risk ||
                                undefined,

                            min_transactions:
                                filters.min_transactions ||
                                undefined,

                            fraud_only:
                                filters.fraud_only,

                            sort_by:
                                filters.sort_by,

                        }

                    );


                if (active) {

                    setProfiles(
                        data.items || []
                    );

                }

            }

            catch (err) {

                console.error(err);


                if (active) {

                    setError(
                        "Unable to load user profiles."
                    );

                    setProfiles([]);

                }

            }

            finally {

                if (active) {

                    setLoading(false);

                }

            }

        }


        loadProfiles();


        return () => {

            active = false;

        };


    }, [

        page,

        filters.user_id,

        filters.merchant,

        filters.min_risk,

        filters.max_risk,

        filters.min_transactions,

        filters.fraud_only,

        filters.sort_by,

    ]);


    return (

        <main className="page profiles-page">


            {/* =================================================
                PAGE HEADER
            ================================================= */}

            <div className="page-heading">

                <div>

                    <p className="eyebrow">
                        USER INTELLIGENCE
                    </p>


                    <h1>
                        Behavioural Profiles
                    </h1>


                    <p>

                        Investigate user behaviour,
                        transaction activity,
                        risk exposure and confirmed
                        fraud history.

                    </p>

                </div>

            </div>


            {/* =================================================
                FILTERS
            ================================================= */}

            <section className="profile-filters">


                <div className="filter-group primary-filter">

                    <label>
                        User ID
                    </label>


                    <input
                        type="number"
                        placeholder="e.g. 1001"
                        value={filters.user_id}
                        onChange={(event) =>
                            updateFilter(
                                "user_id",
                                event.target.value
                            )
                        }
                    />

                </div>


                <div className="filter-group">

                    <label>
                        Merchant
                    </label>


                    <input
                        type="text"
                        placeholder="e.g. Amazon"
                        value={filters.merchant}
                        onChange={(event) =>
                            updateFilter(
                                "merchant",
                                event.target.value
                            )
                        }
                    />

                </div>


                <div className="filter-group">

                    <label>
                        Minimum Risk
                    </label>


                    <input
                        type="number"
                        min="0"
                        max="100"
                        placeholder="0"
                        value={filters.min_risk}
                        onChange={(event) =>
                            updateFilter(
                                "min_risk",
                                event.target.value
                            )
                        }
                    />

                </div>


                <div className="filter-group">

                    <label>
                        Maximum Risk
                    </label>


                    <input
                        type="number"
                        min="0"
                        max="100"
                        placeholder="100"
                        value={filters.max_risk}
                        onChange={(event) =>
                            updateFilter(
                                "max_risk",
                                event.target.value
                            )
                        }
                    />

                </div>


                <div className="filter-group">

                    <label>
                        Minimum Transactions
                    </label>


                    <input
                        type="number"
                        min="0"
                        placeholder="e.g. 10"
                        value={
                            filters.min_transactions
                        }
                        onChange={(event) =>
                            updateFilter(
                                "min_transactions",
                                event.target.value
                            )
                        }
                    />

                </div>


                <div className="filter-group">

                    <label>
                        Sort By
                    </label>


                    <select
                        value={filters.sort_by}
                        onChange={(event) =>
                            updateFilter(
                                "sort_by",
                                event.target.value
                            )
                        }
                    >

                        <option value="transaction_count">
                            Most Transactions
                        </option>

                        <option value="average_risk">
                            Highest Risk
                        </option>

                        <option value="last_seen">
                            Recently Active
                        </option>

                        <option value="user_id">
                            User ID
                        </option>

                    </select>

                </div>


                <div className="filter-actions">


                    <label className="fraud-toggle">

                        <input
                            type="checkbox"
                            checked={
                                filters.fraud_only
                            }
                            onChange={(event) =>
                                updateFilter(
                                    "fraud_only",
                                    event.target.checked
                                )
                            }
                        />


                        <span>
                            Fraud Users Only
                        </span>

                    </label>


                    <button
                        type="button"
                        onClick={clearFilters}
                    >

                        Clear Filters

                    </button>

                </div>

            </section>


            {/* =================================================
                RESULTS HEADER
            ================================================= */}

            <div className="profiles-header">

                <div>

                    <strong>
                        User Profiles
                    </strong>


                    <span>

                        {loading

                            ? "Loading..."

                            : `${profiles.length} profiles shown`}

                    </span>

                </div>

            </div>


            {error && (

                <div className="error-message">

                    {error}

                </div>

            )}


            {loading && (

                <div className="loading-state">

                    Loading user intelligence...

                </div>

            )}


            {!loading &&
                !error &&
                profiles.length === 0 && (

                    <div className="empty-state">

                        No user profiles match the
                        current filters.

                    </div>

                )}


            {!loading &&
                profiles.length > 0 && (

                    <div className="profiles-grid">

                        {profiles.map(
                            (profile) => (

                                <UserProfileCard
                                    key={
                                        profile.user_id
                                    }
                                    profile={
                                        profile
                                    }
                                />

                            )
                        )}

                    </div>

                )}


            {/* =================================================
                PAGINATION
            ================================================= */}

            <div className="pager">

                <button
                    disabled={
                        page === 0 ||
                        loading
                    }
                    onClick={() =>
                        setPage(
                            (current) =>
                                current - 1
                        )
                    }
                >

                    Previous

                </button>


                <span>
                    Page {page + 1}
                </span>


                <button
                    disabled={
                        profiles.length <
                            pageSize ||
                        loading
                    }
                    onClick={() =>
                        setPage(
                            (current) =>
                                current + 1
                        )
                    }
                >

                    Next

                </button>

            </div>

        </main>

    );

}


export default ProfilesPage;