function TopMerchantsTable({ merchants }) {

    return (

        <div
            style={{
                background: "#1b1b1b",
                borderRadius: 12,
                padding: 20,
                flex: 1
            }}
        >

            <h3>🏪 Top Merchants</h3>

            <table
                style={{
                    width: "100%",
                    color: "white"
                }}
            >

                <thead>

                    <tr>

                        <th align="left">Merchant</th>

                        <th align="right">Cases</th>

                    </tr>

                </thead>

                <tbody>

                    {merchants.map(m => (

                        <tr key={m._id}>

                            <td>

                                {m._id}

                            </td>

                            <td align="right">

                                {m.count}

                            </td>

                        </tr>

                    ))}

                </tbody>

            </table>

        </div>

    );

}

export default TopMerchantsTable;